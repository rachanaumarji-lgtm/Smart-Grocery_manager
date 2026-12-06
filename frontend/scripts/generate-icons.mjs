import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

await mkdir('public/icons', { recursive: true });

const svg = `
<svg xmlns="http://www.w3.org/2000/svg"
     width="512" height="512"
     viewBox="0 0 512 512">

  <rect width="512" height="512"
        fill="#166534"/>

  <path d="M125 220 H387 L350 365 H162 Z"
        fill="#ffffff"/>

  <path d="M180 220 L230 145
           M332 220 L282 145"
        stroke="#ffffff"
        stroke-width="22"
        stroke-linecap="round"/>

  <path d="M205 260 V325
           M256 260 V325
           M307 260 V325"
        stroke="#166534"
        stroke-width="16"
        stroke-linecap="round"/>

  <path d="M256 195
           C230 130 290 100 330 115
           C325 170 290 195 256 195"
        fill="#86efac"/>
</svg>
`;

for (const size of [192, 512]) {
  await sharp(Buffer.from(svg))
    .resize(size, size)
    .png()
    .toFile(`public/icons/icon-${size}.png`);
}

await sharp(Buffer.from(svg))
  .resize(512, 512)
  .png()
  .toFile('public/icons/maskable-512.png');

console.log('PWA icons generated successfully.');