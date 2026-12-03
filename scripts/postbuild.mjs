// Salin index.html menjadi 404.html agar host statis (Vercel/Netlify) mengembalikan status 404
// untuk alamat yang tidak dikenal, sementara aplikasi tetap menampilkan halaman 404 yang didesain.
import { copyFileSync } from "node:fs";
copyFileSync("dist/index.html", "dist/404.html");
console.log("dist/404.html dibuat");
