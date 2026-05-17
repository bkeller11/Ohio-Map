/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MAPBOX_TOKEN: string;
  readonly VITE_MAPBOX_STYLE_LIGHT?: string;
  readonly VITE_MAPBOX_STYLE_DARK?: string;
  readonly VITE_CENSUS_API_KEY?: string;
  readonly VITE_DATA_BASE_URL?: string;
  readonly VITE_ZCTA_TILES_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
