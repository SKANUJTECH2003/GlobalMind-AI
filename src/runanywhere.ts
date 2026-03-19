import { RunAnywhere, SDKEnvironment, ModelManager, ModelCategory, LLMFramework } from '@runanywhere/web'
import { LlamaCPP, TextGeneration } from '@runanywhere/web-llamacpp'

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
    id: 'qwen2.5-0.5b-q4_0',
    name: 'Qwen 2.5 0.5B Q4_0',
    repo: 'Qwen/Qwen2.5-0.5B-Instruct-GGUF',
    files: ['qwen2.5-0.5b-instruct-q4_0.gguf'],
    framework: LLMFramework.LlamaCpp,
    modality: ModelCategory.Language,
    memoryRequirement: 400_000_000,
  },
]

let _initPromise: Promise<void> | null = null

export async function initSDK(): Promise<void> {
  if (_initPromise) return _initPromise

  _initPromise = (async () => {
    await RunAnywhere.initialize({ environment: SDKEnvironment.Development, debug: true })
    await LlamaCPP.register()
    RunAnywhere.registerModels(MODELS)
  })()

  return _initPromise
}

export async function initModel(): Promise<string> {
  if (!ModelManager.getModels().length) {
    throw new Error('No models registered')
  }

  const model = ModelManager.getModels().find((m) => m.id === 'lfm2-350m-q4_k_m')

  if (!model) {
    throw new Error('Model not found')
  }

  if (model.status !== 'downloaded' && model.status !== 'loaded') {
    await ModelManager.downloadModel(model.id)
  }

  await ModelManager.loadModel(model.id, { coexist: true })

  return model.id
}

export async function generateAnswer(prompt: string): Promise<string> {
  const { stream, result } = await TextGeneration.generateStream(prompt, {
    maxTokens: 220,
    temperature: 0.65,
  })

  let text = ''
  for await (const token of stream) {
    text += token
  }

  await result
  return text
}
