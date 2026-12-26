// Entry of the bundled iOS app: installs the native adapters, then starts the
// unchanged HostV2 app. The web build never loads this file.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { installPlatformAuthStorage } from '../../../src/lib/platformAuthStorage.js';
import { acceptAuthCallback } from './authCallback.mjs';
import { installBlobDownloads } from './blobDownloads.mjs';

const REDIRECT = process.env.REACT_APP_AUTH_REDIRECT || 'com.noguessworksystems.events://auth-callback';

function alertLine(text) {
  const node = document.createElement('p');
  node.setAttribute('role', 'alert');
  node.textContent = text;
  node.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:12px;right:12px;z-index:2147483647;padding:16px;border-radius:12px;background:#322b29;color:#fff';
  document.body.append(node);
  setTimeout(() => node.remove(), 8000);
}

async function authStorage() {
  const Secure = registerPlugin('SecureAuthStorage');
  try {
    // Probe before any module can create the auth client.
    await Secure.get({ key: '__ngw_probe__' });
    return {
      getItem: async (key) => (await Secure.get({ key })).value ?? null,
      setItem: (key, value) => Secure.set({ key, value }),
      removeItem: (key) => Secure.remove({ key }),
    };
  } catch {
    // No Keychain (an unsigned simulator build has no entitlement). Keep the
    // session in memory only: tokens never go to WebView storage, and a
    // relaunch signs the host out.
    const held = new Map();
    return {
      getItem: async (key) => held.get(key) ?? null,
      setItem: async (key, value) => { held.set(key, value); },
      removeItem: async (key) => { held.delete(key); },
    };
  }
}

async function saveThroughShareSheet(name, blob) {
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  // The cache file stays: the receiving app reads it after the sheet closes.
  const file = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache });
  await Share.share({ files: [file.uri], dialogTitle: 'Save or share' });
}

async function boot() {
  if (!Capacitor.isNativePlatform()) {
    // The invite preview frames this same page; Capacitor's bridge is injected
    // into the top frame only, so the frame starts the app without it.
    if (window.parent !== window) { await import('../../../hostv2/src/main.jsx'); return; }
    throw new Error('This bundled build must run in the installed app.');
  }
  installPlatformAuthStorage(await authStorage());
  Object.defineProperty(navigator, 'share', { configurable: true, value: async ({ title, text, url }) => {
    await Share.share({ title, text, url, dialogTitle: title });
  } });
  // Every "download a copy", calendar file and photo save is an <a download> on a
  // blob: URL, which WKWebView ignores. Hand those to the share sheet instead.
  installBlobDownloads(window, saveThroughShareSheet, () => alertLine('The file was not saved. Try again.'));

  const handleUrl = async ({ url }) => {
    try {
      const { supabase } = await import('../../../src/lib/supabaseClient.js');
      await acceptAuthCallback(url, REDIRECT, supabase?.auth);
    } catch { alertLine('Sign-in could not be completed. Request a new sign-in link from Settings.'); }
  };
  await App.addListener('appUrlOpen', handleUrl);
  const launch = await App.getLaunchUrl();
  if (launch?.url) await handleUrl(launch);
  await Keyboard.setAccessoryBarVisible({ isVisible: true }).catch(() => {});
  await import('../../../hostv2/src/main.jsx');
}
boot().catch(() => {
  document.getElementById('root').textContent = 'This app could not finish opening. Close and reopen it. Your plan has not been changed.';
});
