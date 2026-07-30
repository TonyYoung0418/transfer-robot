declare module 'urdf-loader' {
  import type { Object3D, LoadingManager } from 'three'

  export default class URDFLoader {
    manager: LoadingManager
    packages: Record<string, string>
    load(
      url: string,
      onLoad: (robot: Object3D) => void,
      onProgress?: (event: ProgressEvent) => void,
      onError?: (error: unknown) => void,
    ): void
    parse(content: string | Element | Document): Object3D
  }
}
