// Lapisan AI No Sisa. Urutan mesin:
//  1. Server proxy /api/ai (kunci Gemini disimpan aman di server, lihat api/ai.js)
//  2. Kunci Gemini milik pengguna (Pengaturan > AI), dipanggil dari browser
//  3. Bila keduanya tidak tersedia, halaman memakai mesin prediksi No Sisa (forecast.js)
import { getSetting, KEYS } from "./storage";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export const GEMINI_MODELS = [
  { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash (disarankan)" },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite (lebih hemat)" },
  { id: "gemini-3.1-flash-lite", label: "Gemini 3.1 Flash-Lite (lebih hemat, lebih tua)" },
];

export class GeminiError extends Error {}

let proxyState = null; // null = belum dicek, true/false

export async function serverAIAvailable() {
  if (proxyState !== null) return proxyState;
  try {
    const r = await fetch("/api/ai", { method: "GET" });
    const j = r.ok ? await r.json().catch(() => null) : null;
    proxyState = Boolean(j?.ok);
  } catch {
    proxyState = false;
  }
  return proxyState;
}

function userKey(apiKey) {
  return apiKey || getSetting(KEYS.GEMINI_API_KEY) || import.meta.env.VITE_GEMINI_API_KEY || "";
}

export async function aiEngine() {
  if (await serverAIAvailable()) return "gemini-server";
  if (userKey()) return "gemini";
  return "lokal";
}

export const ENGINE_LABEL = { "gemini-server": "Gemini", gemini: "Gemini", lokal: "Mesin No Sisa" };

/** Panggil Gemini (server atau kunci pengguna) dengan output JSON terstruktur. */
async function generateJSON({ apiKey, model, prompt, schema, temperature }) {
  const m = model || getSetting(KEYS.GEMINI_MODEL, GEMINI_MODELS[0].id);
  const body = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature, responseMimeType: "application/json", responseSchema: schema },
  };
  let res;
  if (await serverAIAvailable()) {
    res = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: m, body }) });
  } else {
    const key = userKey(apiKey);
    if (!key) throw new GeminiError("NO_KEY");
    res = await fetch(`${API_BASE}/${m}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new GeminiError(`Layanan AI menolak permintaan (${res.status}). ${errBody.slice(0, 160)}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ?? "";
  if (!text) throw new GeminiError("Layanan AI tidak mengembalikan hasil. Coba lagi.");
  try {
    return JSON.parse(text);
  } catch {
    throw new GeminiError("Hasil AI tidak terbaca. Coba lagi.");
  }
}

/**
 * Memanggil Gemini generateContent dengan output terstruktur (JSON schema)
 * supaya hasilnya bisa langsung dipetakan ke UI kartu menu.
 */
export async function generateMenuPlan({ apiKey, model, ingredients, portions, notes }) {

  const schema = {
    type: "OBJECT",
    properties: {
      menus: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            name: { type: "STRING" },
            description: { type: "STRING" },
            main_ingredients: { type: "ARRAY", items: { type: "STRING" } },
            uses_expiring_stock: { type: "BOOLEAN" },
            portions: { type: "NUMBER" },
            nutrition: {
              type: "OBJECT",
              properties: {
                calories_kcal: { type: "NUMBER" },
                protein_g: { type: "NUMBER" },
                carbs_g: { type: "NUMBER" },
                fat_g: { type: "NUMBER" },
              },
              required: ["calories_kcal", "protein_g", "carbs_g", "fat_g"],
            },
            waste_reduction_note: { type: "STRING" },
          },
          required: ["name", "description", "main_ingredients", "portions", "nutrition"],
        },
      },
      procurement_tip: { type: "STRING" },
    },
    required: ["menus"],
  };

  const prompt = `Kamu adalah AI Menu & Nutrition Planner untuk platform "No Sisa", aplikasi manajemen dapur komersial (restoran/catering) yang berfokus mencegah food waste.

Bahan yang tersedia di dapur saat ini (termasuk yang hampir kedaluwarsa, prioritaskan pemakaiannya):
${ingredients}

Target jumlah porsi: ${portions}
Catatan tambahan dari pengguna: ${notes || "(tidak ada)"}

Tugas kamu:
1. Susun 3 rekomendasi menu yang HANYA menggunakan (atau mayoritas menggunakan) bahan-bahan di atas, diprioritaskan pada bahan yang hampir kedaluwarsa.
2. Untuk tiap menu, berikan estimasi kandungan gizi per porsi (kalori, protein, karbohidrat, lemak) yang masuk akal secara kuliner.
3. Tandai uses_expiring_stock = true jika menu ini secara aktif menghabiskan bahan yang berisiko terbuang.
4. Tulis waste_reduction_note singkat (1 kalimat) yang menjelaskan bagaimana menu ini membantu mengurangi sisa bahan.
5. Berikan satu procurement_tip singkat: bahan apa yang sebaiknya TIDAK usah dibeli lagi minggu ini karena masih ada stok.

Gunakan Bahasa Indonesia. Jawab HANYA dalam format JSON sesuai schema, tanpa teks tambahan.`;

  return generateJSON({ apiKey, model, prompt, schema, temperature: 0.8 });
}

/**
 * Prediksi ketahanan stok terhadap menu yang sedang berjalan,
 * plus rekomendasi belanja untuk menghindari food waste / kehabisan stok.
 */
export async function predictStockOutlook({ apiKey, model, menus, inventory, dailyPortions, notes }) {

  const schema = {
    type: "OBJECT",
    properties: {
      menu_outlook: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            menu_name: { type: "STRING" },
            estimated_portions_left: { type: "NUMBER" },
            days_until_stockout: { type: "NUMBER" },
            bottleneck_ingredient: { type: "STRING" },
            status: { type: "STRING", enum: ["aman", "hampir habis", "kritis"] },
            note: { type: "STRING" },
          },
          required: ["menu_name", "estimated_portions_left", "bottleneck_ingredient", "status", "note"],
        },
      },
      restock_recommendations: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            ingredient: { type: "STRING" },
            urgency: { type: "STRING", enum: ["segera", "minggu ini", "belum perlu"] },
            suggested_qty: { type: "STRING" },
            reason: { type: "STRING" },
          },
          required: ["ingredient", "urgency", "suggested_qty", "reason"],
        },
      },
      waste_risk_alerts: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            ingredient: { type: "STRING" },
            reason: { type: "STRING" },
            suggested_action: { type: "STRING" },
          },
          required: ["ingredient", "reason", "suggested_action"],
        },
      },
      summary: { type: "STRING" },
    },
    required: ["menu_outlook", "restock_recommendations", "summary"],
  };

  const inventoryText = inventory
    .map((i) => `- ${i.name}: stok ${i.stock} (status: ${i.status})`)
    .join("\n");

  const prompt = `Kamu adalah AI Stock & Menu Advisor untuk platform "No Sisa", aplikasi manajemen dapur komersial (restoran/catering) yang berfokus mencegah food waste sekaligus mencegah kehabisan stok.

Stok bahan baku saat ini:
${inventoryText}

Menu yang sedang aktif dijual / ingin dianalisis:
${menus}

Rata-rata porsi terjual per hari (jika ada): ${dailyPortions || "tidak diketahui, gunakan estimasi wajar"}
Catatan tambahan dari pengguna: ${notes || "(tidak ada)"}

Tugas kamu:
1. Untuk setiap menu, perkirakan berapa porsi lagi yang bisa dibuat dari stok saat ini (estimated_portions_left), dan kalau memungkinkan berapa hari lagi sebelum stok habis (days_until_stockout) berdasarkan rata-rata penjualan harian.
2. Identifikasi bahan yang jadi "bottleneck" (paling cepat habis / paling membatasi) untuk tiap menu.
3. Tentukan status tiap menu: "aman" (stok cukup >5 hari), "hampir habis" (2-5 hari), atau "kritis" (<2 hari / bisa habis besok).
4. Buat daftar restock_recommendations: bahan apa saja yang perlu dibeli, seberapa mendesak, dan estimasi jumlah yang wajar dibeli (bukan berlebihan, supaya tidak menimbulkan sisa baru).
5. Buat waste_risk_alerts: bahan yang stoknya berlebih/hampir kedaluwarsa dibanding kecepatan pemakaiannya, dengan saran aksi (misal: buat menu promo, kurangi porsi menu tertentu, dsb).
6. Tulis summary singkat (2-3 kalimat) kesimpulan keseluruhan.

Gunakan Bahasa Indonesia. Jawab HANYA dalam format JSON sesuai schema, tanpa teks tambahan.`;

  return generateJSON({ apiKey, model, prompt, schema, temperature: 0.6 });
}

/**
 * Circular Recovery, analisis jalur pengolahan limbah organik
 * (maggot BSF / kompos / biogas). Berat limbah selalu dari input
 * pengguna/timbangan; AI hanya menilai kecocokan & persyaratan.
 */
export async function analyzeWasteRecovery({ apiKey, model, record, ruleAnalysis, partners, operationalContext }) {

  const schema = {
    type: "OBJECT",
    properties: {
      data_sufficient: { type: "BOOLEAN" },
      missing_info: { type: "ARRAY", items: { type: "STRING" } },
      recommendations: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            pathway: { type: "STRING", enum: ["donasi", "pakan", "bsf", "kompos", "biogas"] },
            suitability: { type: "STRING", enum: ["sesuai", "bersyarat", "tidak disarankan"] },
            reason: { type: "STRING" },
            requirements_to_verify: { type: "ARRAY", items: { type: "STRING" } },
          },
          required: ["pathway", "suitability", "reason", "requirements_to_verify"],
        },
      },
      handling_tips: { type: "ARRAY", items: { type: "STRING" } },
      prevention_tip: { type: "STRING" },
      summary: { type: "STRING" },
    },
    required: ["data_sufficient", "recommendations", "summary"],
  };

  const partnerText = partners
    .map((p) => `- ${p.name} (${p.type}; menerima: ${p.accepts.join(", ")}; syarat: ${p.requirements.join("; ")})`)
    .join("\n");

  const prompt = `Kamu adalah AI Waste Analyst untuk modul "Circular Recovery" di platform "No Sisa", menyalurkan food waste dapur komersial ke penerima: donasi pangan (bank pangan/lembaga donasi, khusus makanan berlebih yang masih layak konsumsi), pengolah pakan ternak, maggot Black Soldier Fly, pengomposan, dan biogas.

Data limbah (dicatat pengguna; berat dari ${record.weightMethod === "timbangan" ? "timbangan" : "input manual staf"}):
- Kategori: ${record.category}
- Berat: ${record.weightKg} kg
- Sumber: ${record.source}${record.sourceRef ? ` (${record.sourceRef})` : ""}
- Status pemilahan: ${record.contamination}${
    record.category === "layak_konsumsi"
      ? `\n- Penyimpanan: ${record.storage}\n- Batas aman konsumsi: ${new Date(record.safeUntil).toLocaleString("id-ID")}`
      : ""
  }
- Karakteristik: ${record.flags.length ? record.flags.join(", ") : record.noSpecialFlags ? "tidak ada karakteristik khusus" : "belum diisi"}
- Catatan: ${record.notes || "(tidak ada)"}

Hasil analisis berbasis aturan No Sisa (pembanding):
${JSON.stringify(ruleAnalysis.recommendations.map((r) => ({ pathway: r.pathway, suitability: r.suitability })))}

Persyaratan mitra pengolah yang tersedia:
${partnerText}

Konteks operasional dapur (data yang tersedia di No Sisa):
${operationalContext || "(tidak ada)"}

Tugas kamu:
1. Nilai kecocokan tiap jalur (donasi, pakan, bsf, kompos, biogas). Donasi HANYA untuk makanan layak konsumsi yang belum disajikan dan belum melewati batas aman; ikuti hierarki pemulihan pangan (manusia > pakan > energi > kompos). Beri label "sesuai", "bersyarat", atau "tidak disarankan", dengan alasan singkat berdasarkan kategori, berat, dan karakteristik material.
2. Untuk tiap jalur, tulis persyaratan yang HARUS diverifikasi ke mitra sebelum penyaluran. Jangan pernah menyatakan limbah PASTI cocok, keputusan akhir mengikuti persyaratan mitra pengolah.
3. Jika data tidak cukup untuk menilai dengan aman, set data_sufficient = false dan isi missing_info dengan informasi yang perlu dilengkapi pengguna.
4. handling_tips: 2-3 tips penanganan sebelum pengambilan (pemilahan, penyimpanan, penirisan).
5. prevention_tip: satu saran pencegahan agar limbah serupa berkurang, berdasarkan sumber limbah & konteks operasional. Jangan mengarang angka.
6. summary: 1-2 kalimat kesimpulan.
7. Jangan mengubah atau menebak berat limbah.

Gunakan Bahasa Indonesia. Jawab HANYA dalam format JSON sesuai schema, tanpa teks tambahan.`;

  return generateJSON({ apiKey, model, prompt, schema, temperature: 0.3 });
}

/** Tes cepat kunci Gemini milik pengguna (halaman Pengaturan). */
export async function testGeminiKey({ apiKey, model = GEMINI_MODELS[0].id } = {}) {
  const key = userKey(apiKey);
  if (!key) throw new GeminiError("Isi kunci API dulu.");
  const res = await fetch(`${API_BASE}/${model}:generateContent?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: "Balas dengan satu kata: siap" }] }], generationConfig: { maxOutputTokens: 10 } }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new GeminiError(`Kunci tidak valid atau model tidak tersedia (${res.status}). ${t.slice(0, 160)}`);
  }
  return true;
}
