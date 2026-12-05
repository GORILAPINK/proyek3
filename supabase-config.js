/**
 * Konfigurasi Opsional Supabase (Auth & Storage) — COMITHRIFT
 *
 * Dual-Mode:
 * - Jika SUPABASE_URL dan SUPABASE_ANON_KEY diisi, form login email/password
 *   menggunakan Supabase Auth asli dan upload foto produk mengunggah ke bucket
 *   Supabase Storage (`produk-images`).
 * - Jika dibiarkan kosong (''), aplikasi otomatis berjalan dengan mode lokal/dev
 *   (`/api/dev/tokens` dan URL/Data URL).
 */
(function (global) {
    'use strict';

    const SUPABASE_URL = 'https://pnhcuzeqoicrkltobcfr.supabase.co'; // Contoh: 'https://xxxxxxxxxxxx.supabase.co'
    const SUPABASE_ANON_KEY = 'sb_publishable_Yfli7lok8DLmcakBLNpZNA_PnwG0trc'; // Isi dengan anon public key dari Supabase (Project Settings > API)
    const STORAGE_BUCKET = 'produk-images';

    // Konfigurasi URL Backend (Otomatis localhost saat dev, isi PRODUCTION_API_URL saat deploy)
    const PRODUCTION_API_URL = 'https://be-comithrift-production.up.railway.app'; // Contoh: 'https://be-comithrift.onrender.com' (tanpa /api dan tanpa slash di akhir)
    const LOCAL_API_URL = 'http://localhost:8080';

    const hostname = (global.location && global.location.hostname) || '';
    const IS_LOCAL = !hostname || hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
    const cleanProdApiUrl = String(PRODUCTION_API_URL || '').trim().replace(/\/+$/, '');
    const API_ROOT = IS_LOCAL ? LOCAL_API_URL : (cleanProdApiUrl || LOCAL_API_URL);
    const API_BASE_URL = `${API_ROOT}/api`;

    function normalizedUrl() {
        return String(SUPABASE_URL || '').trim().replace(/\/+$/, '');
    }

    function isConfigured() {
        return Boolean(normalizedUrl() && String(SUPABASE_ANON_KEY || '').trim());
    }

    async function signInWithPassword(email, password) {
        if (!isConfigured()) {
            throw new Error('Konfigurasi Supabase belum diisi.');
        }

        const baseUrl = normalizedUrl();
        const anonKey = String(SUPABASE_ANON_KEY).trim();

        const authRes = await fetch(`${baseUrl}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'apikey': anonKey
            },
            body: JSON.stringify({ email, password })
        });

        const authJson = await authRes.json().catch(() => ({}));
        if (!authRes.ok || !authJson.access_token) {
            const msg = authJson.error_description || authJson.msg || authJson.message || 'Email atau kata sandi salah.';
            throw new Error(msg);
        }

        let role = email.toLowerCase().includes('admin') ? 'Admin' : 'Relawan';
        let nama = role === 'Admin' ? 'Admin COMITHRIFT' : 'Relawan Tebar Cinta';

        // Coba ambil peran & nama resmi dari tabel profil_pengguna (jika RLS SELECT mengizinkan)
        if (authJson.user && authJson.user.id) {
            try {
                const profileRes = await fetch(
                    `${baseUrl}/rest/v1/profil_pengguna?id_pengguna=eq.${encodeURIComponent(authJson.user.id)}&select=nama,peran&limit=1`,
                    {
                        headers: {
                            'apikey': anonKey,
                            'Authorization': `Bearer ${authJson.access_token}`
                        }
                    }
                );
                if (profileRes.ok) {
                    const rows = await profileRes.json();
                    if (Array.isArray(rows) && rows.length > 0) {
                        if (rows[0].peran) role = rows[0].peran;
                        if (rows[0].nama) nama = rows[0].nama;
                    }
                }
            } catch (_) { }
        }

        return {
            access_token: authJson.access_token,
            role,
            nama,
            email: (authJson.user && authJson.user.email) || email
        };
    }

    async function uploadProductImage(file, accessToken) {
        if (!isConfigured()) {
            throw new Error('Konfigurasi Supabase belum diisi.');
        }
        if (!file || !accessToken) {
            throw new Error('File gambar atau token autentikasi tidak tersedia.');
        }

        const baseUrl = normalizedUrl();
        const anonKey = String(SUPABASE_ANON_KEY).trim();

        const mimeToExt = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp'
        };
        const ext = mimeToExt[file.type] || 'jpg';
        const objectPath = `produk/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

        const uploadRes = await fetch(`${baseUrl}/storage/v1/object/${STORAGE_BUCKET}/${objectPath}`, {
            method: 'POST',
            headers: {
                'apikey': anonKey,
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': file.type || 'image/jpeg',
                'x-upsert': 'false'
            },
            body: file
        });

        if (!uploadRes.ok) {
            const errJson = await uploadRes.json().catch(() => ({}));
            throw new Error(errJson.message || errJson.error || `Gagal upload ke Storage (${uploadRes.status})`);
        }

        return `${baseUrl}/storage/v1/object/public/${STORAGE_BUCKET}/${objectPath}`;
    }

    global.COMITHRIFT_CONFIG = {
        IS_LOCAL,
        API_ROOT,
        API_BASE_URL,
        PRODUCTION_API_URL: cleanProdApiUrl
    };

    global.COMITHRIFT_SUPABASE = {
        SUPABASE_URL,
        SUPABASE_ANON_KEY,
        STORAGE_BUCKET,
        isConfigured,
        signInWithPassword,
        uploadProductImage
    };
})(window);
