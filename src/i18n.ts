import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const resources = {
  en: {
    translation: {
      title: 'GlobalMind AI',
      subtitle: 'Local browser AI for summaries, quizzes, and file chat',
      dashboard: 'Global Dashboard',
      privacy: 'Privacy Command Center',
      models: 'Model Manager',
      initialize: 'Initialize AI Engine',
      status: 'Status',
      loading: 'Loading...',
      ready: 'Ready',
      summarize: 'Summarize Document',
      quiz: 'Generate Quiz',
      chat: 'Chat with Files',
      promptPlaceholder: 'Paste text or ask something...',
      run: 'Run',
      zeroData: '0% data transmission — all processing local',
      modelInited: 'RunAnywhere initialized with model',
      download: 'Download & Load Model',
      conventionalMessage: 'A clean premium app experience appears here.',
    },
  },
  es: {
    translation: {
      title: 'GlobalMind AI',
      subtitle: 'IA local en navegador para resúmenes, pruebas y chat con archivos',
      dashboard: 'Panel Global',
      privacy: 'Centro de Comando de Privacidad',
      models: 'Administrador de Modelos',
      initialize: 'Iniciar Motor AI',
      status: 'Estado',
      loading: 'Cargando...',
      ready: 'Listo',
      summarize: 'Resumir Documento',
      quiz: 'Generar Quiz',
      chat: 'Chat con Archivos',
      promptPlaceholder: 'Pega texto o pregunta algo...',
      run: 'Ejecutar',
      zeroData: '0% transmisión de datos — todo local',
      modelInited: 'RunAnywhere inicializado con modelo',
      download: 'Descargar y Cargar Modelo',
      conventionalMessage: 'Una experiencia premium y limpia aparece aquí.',
    },
  },
}

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
})

export default i18n
