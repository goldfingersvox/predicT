interface ImportMetaEnv {
  readonly VITE_MAPBOX_TOKEN: string
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module 'mapbox-gl/dist/mapbox-gl.css'
declare module '@mantine/core/styles.css'

declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}
