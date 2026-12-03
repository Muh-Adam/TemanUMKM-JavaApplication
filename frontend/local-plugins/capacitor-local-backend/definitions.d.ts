export interface TemanUMKMLokalPlugin {
  request(options: { path: string; body: string }): Promise<Record<string, unknown>>;
  exportXlsx(options: { payload: string }): Promise<{ base64: string }>;
}

export declare const TemanUMKMLokal: TemanUMKMLokalPlugin;
