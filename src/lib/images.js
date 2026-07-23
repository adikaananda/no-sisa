/**
 * ============================================================
 *  GANTI GAMBAR DI SINI
 * ============================================================
 * Semua gambar aplikasi dikumpulkan di satu file ini supaya
 * gampang diganti. Tinggal timpa value URL dengan link gambar
 * kamu sendiri (atau import dari /src/assets/nama-file.jpg),
 * struktur objeknya jangan diubah supaya komponen lain nggak error.
 *
 * Rekomendasi ukuran:
 *  - hero / banner   : 1600x1000 (landscape)
 *  - kitchen/food    : 800x800 (square) atau 4:3
 *  - avatar          : 200x200 (square)
 * ============================================================
 */

export const images = {
  brand: {
    logoMark:
      "/images/nosisa.png", // ganti dengan logo No Sisa (ikon mangkuk)
  },

  hero: {
    // Dashboard hero — dapur komersial yang sibuk, nuansa hangat
    kitchenAction:
      "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1600&q=80",
    // Landing / login hero — sayuran segar tersusun rapi
    freshProduce:
      "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=1600&q=80",
  },

  cards: {
    vegetablesCrate:
      "https://images.unsplash.com/photo-1518843875459-f738682238a6?auto=format&fit=crop&w=800&q=80",
    chefPlating:
      "https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=800&q=80",
    coldStorage:
      "https://images.unsplash.com/photo-1584473457406-6240486418e9?auto=format&fit=crop&w=800&q=80",
    farmersMarket:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80",
    cateringSetup:
      "https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=80",
  },

  ingredients: {
    tomatoes:
      "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=200&q=80",
    chicken:
      "https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=200&q=80",
    milk:
      "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=200&q=80",
    leafyGreens:
      "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=200&q=80",
    carrots:
      "https://images.unsplash.com/photo-1447175008436-054170c2e979?auto=format&fit=crop&w=200&q=80",
    bread:
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=200&q=80",
  },

  team: {
    avatar1:
      "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80",
    avatar2:
      "https://images.unsplash.com/photo-1607746882042-944635dfe10e?auto=format&fit=crop&w=200&q=80",
  },
};

export default images;
