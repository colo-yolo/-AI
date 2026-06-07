import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentFile = fileURLToPath(import.meta.url);
const rootFromCore = resolve(dirname(currentFile), '..', '..');

export const PROJECT_ROOT = rootFromCore;
export const DEFAULT_SOURCE_ROOT = 'E:\\BaiduNetdiskDownload\\天纪训练记录';
export const DEFAULT_DISTILLED_DIR = resolve(PROJECT_ROOT, 'distilled');
export const DEFAULT_VERIFICATION_DIR = resolve(PROJECT_ROOT, 'verification');
export const DEFAULT_USER_DATA_DIR = resolve(PROJECT_ROOT, 'user_data');

export function resolveProjectPath(...parts) {
  return resolve(PROJECT_ROOT, ...parts);
}
