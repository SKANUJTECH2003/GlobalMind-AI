import { RunAnywhere, SDKEnvironment, ModelManager, ModelCategory, LLMFramework, VoicePipeline, AudioCapture, AudioPlayback, SpeechActivity } from '@runanywhere/web'
import { LlamaCPP, TextGeneration } from '@runanywhere/web-llamacpp'
import { ONNX, VAD } from '@runanywhere/web-onnx'
// @ts-expect-error missing types in pdfjs-dist import path
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf'

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`

const MODELS = [
  {
    id: 'lfm2-350m-q4_k_m',
    name: 'LFM2 350M Q4_K_M',
    repo: 'LiquidAI/LFM2-350M-GGUF',
    files: ['LFM2-350M-Q4_K_M.gguf'],
    framework: LLMFramework.LlamaCpp,
    modality: ModelCategory.Language,
    memoryRequirement: 250_000_000,
  },
  {
    id: 'sherpa-onnx-whisper-tiny.en',
    name: 'Whisper Tiny English',
    url: 'https://huggingface.co/runanywhere/sherpa-onnx-whisper-tiny.en/resolve/main/sherpa-onnx-whisper-tiny.en.tar.gz',
    framework: LLMFramework.ONNX,
    modality: ModelCategory.SpeechRecognition,
    artifactType: 'archive' as const,
    memoryRequirement: 105_000_000,
  },
  {
    id: 'vits-piper-en_US-lessac-medium',
    name: 'Piper TTS',
    url: 'https://huggingface.co/runanywhere/vits-piper-en_US-lessac-medium/resolve/main/vits-piper-en_US-lessac-medium.tar.gz',
    framework: LLMFramework.ONNX,
    modality: ModelCategory.SpeechSynthesis,
    artifactType: 'archive' as const,
    memoryRequirement: 65_000_000,
  },
  {
    id: 'silero-vad-v5',
    name: 'Silero VAD v5',
    url: 'https://huggingface.co/runanywhere/silero-vad-v5/resolve/main/silero_vad.onnx',
    framework: LLMFramework.ONNX,
    modality: ModelCategory.Audio,
    memoryRequirement: 5_000_000,
  },
]

let initialized = false
let latentState = { lastLatency: 0 }

export const LocalAIProvider = {
  async initialize() {
    if (initialized) return
    await RunAnywhere.initialize({ environment: SDKEnvironment.Development, debug: true })
    await LlamaCPP.register()
    await ONNX.register()
    RunAnywhere.registerModels(MODELS)
    initialized = true
  },

  async loadModels() {
    for (const model of MODELS) {
      await ModelManager.downloadModel(model.id)
      await ModelManager.loadModel(model.id, { coexist: true })
    }
  },

  async parsePdf(file: File) {
    const arrayBuffer = await file.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
    let fullText = ''

    for (let i = 1; i <= pdf.numPages; i += 1) {
      const page = await pdf.getPage(i)
      const textContent = await page.getTextContent()
      const pageText = textContent.items.map((item: any) => item.str).join(' ')
      fullText += `\n\nPage ${i}: ${pageText}`
    }

    return fullText
  },

  async analyzeDocument(text: string) {
    const prompt = `Summarize the following document deeply and provide key insights:\n\n${text}`
    const start = performance.now()
    const summary = await this.runTextGeneration(prompt, { maxTokens: 300, temperature: 0.35 })
    const latency = performance.now() - start
    latentState.lastLatency = latency
    return { summary, insights: this.extractInsights(summary), latency }
  },

  async generateGlobalQuiz(text: string) {
    const prompt = `From the following text, generate 5 adaptive multiple-choice questions (beginner, intermediate, advanced) with answers and short justifications:\n\n${text}`
    const start = performance.now()
    const output = await this.runTextGeneration(prompt, { maxTokens: 400, temperature: 0.5 })
    const latency = performance.now() - start
    latentState.lastLatency = latency
    return { quiz: output, latency }
  },

  async voiceAssistant() {
    const pipeline = new VoicePipeline()

    await this.initialize()
    await this.loadModels()

    const mic = new AudioCapture({ sampleRate: 16000 })
    VAD.reset()

    return new Promise((resolve, reject) => {
      const onSpeech = async (activity: SpeechActivity) => {
        if (activity === SpeechActivity.Ended) {
          const segment = VAD.popSpeechSegment()
          if (!segment || segment.samples.length < 1600) return

          mic.stop()
          unsubscribe()

          try {
            const result = await pipeline.processTurn(
              segment.samples,
              { maxTokens: 120, temperature: 0.7, systemPrompt: 'You are a study assistant.' },
              {
                onTranscription: (text) => console.log('Transcribed:', text),
                onResponseToken: (token) => console.log('LLM token', token),
                onResponseComplete: (text) => console.log('LLM complete', text),
                onSynthesisComplete: async (audio, sampleRate) => {
                  const player = new AudioPlayback({ sampleRate })
                  await player.play(audio, sampleRate)
                  player.dispose()
                },
                onError: (error) => reject(error),
              }
            )
            resolve(result)
          } catch (err) {
            reject(err)
          }
        }
      }

      const unsubscribe = VAD.onSpeechActivity(onSpeech)

      mic.start(
        (chunk: Float32Array) => {
          VAD.processSamples(chunk)
        },
        (level: number) => console.log('Mic level', level)
      ).catch(reject)
    })
  },

  async runTextGeneration(prompt: string, options = { maxTokens: 200, temperature: 0.7 }) {
    const { stream, result } = await TextGeneration.generateStream(prompt, options)
    let text = ''
    for await (const token of stream) {
      text += token
    }
    await result
    return text
  },

  extractInsights(summary: string) {
    return summary
      .split('\n')
      .filter((line) => line.trim().length > 0)
      .slice(0, 5)
  },

  getLatency() {
    return latentState.lastLatency
  },
}
