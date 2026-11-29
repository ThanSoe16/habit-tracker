import { mkdir, writeFile, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
// Reuse the same artwork as the PWA; no separate mobile logo to maintain.
const source = resolve(root, 'public/logo/512.png');
const white = '#ffffff';
const transparent = { r: 255, g: 255, b: 255, alpha: 0 };

async function save(path, contents) {
  const target = resolve(root, path);
  await mkdir(resolve(target, '..'), { recursive: true });
  await writeFile(target, contents);
}

async function logo(size) {
  return sharp(source)
    .resize(size, size)
    .flatten({ background: white })
    .removeAlpha()
    .png()
    .toBuffer();
}

async function centeredLogo(width, height, size, background = white) {
  return sharp({ create: { width, height, channels: 4, background } })
    .composite([{ input: await logo(size), gravity: 'center' }])
    .png()
    .toBuffer();
}

const iosAssets = 'ios/App/App/Assets.xcassets';
// iOS App Store icons must be opaque even when the source PNG has an alpha channel.
await save(`${iosAssets}/AppIcon.appiconset/AppIcon-512@2x.png`, await logo(1024));
const iosSplash = await centeredLogo(2732, 2732, 512);
for (const name of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
  await save(`${iosAssets}/Splash.imageset/${name}`, iosSplash);
}

const androidRes = 'android/app/src/main/res';
for (const [density, scale] of [
  ['mdpi', 1],
  ['hdpi', 1.5],
  ['xhdpi', 2],
  ['xxhdpi', 3],
  ['xxxhdpi', 4],
]) {
  const size = 48 * scale;
  const icon = await logo(size);
  await save(`${androidRes}/mipmap-${density}/ic_launcher.png`, icon);
  const circle = Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="white"/></svg>`,
  );
  await save(
    `${androidRes}/mipmap-${density}/ic_launcher_round.png`,
    await sharp(icon)
      .ensureAlpha()
      .composite([{ input: circle, blend: 'dest-in' }])
      .png()
      .toBuffer(),
  );
  // The existing logo has its own margin. At 84dp inside a 108dp layer, its artwork
  // stays inside the adaptive icon's central safe region across launcher masks.
  await save(
    `${androidRes}/mipmap-${density}/ic_launcher_foreground.png`,
    await centeredLogo(108 * scale, 108 * scale, 84 * scale, transparent),
  );
}

// Keep the generated platform's existing screen dimensions and density qualifiers.
const splashes = [
  ['drawable', 480, 320],
  ['drawable-land-mdpi', 480, 320],
  ['drawable-port-mdpi', 320, 480],
  ['drawable-land-hdpi', 800, 480],
  ['drawable-port-hdpi', 480, 800],
  ['drawable-land-xhdpi', 1280, 720],
  ['drawable-port-xhdpi', 720, 1280],
  ['drawable-land-xxhdpi', 1600, 960],
  ['drawable-port-xxhdpi', 960, 1600],
  ['drawable-land-xxxhdpi', 1920, 1280],
  ['drawable-port-xxxhdpi', 1280, 1920],
];
for (const [directory, width, height] of splashes) {
  await save(
    `${androidRes}/${directory}/splash.png`,
    await centeredLogo(width, height, Math.round(Math.min(width, height) * 0.4)),
  );
}

// Android 12+ uses the launcher icon for its system launch screen. The older
// template drawable names remain valid if referenced by a platform theme.
await save(
  `${androidRes}/drawable/ic_launcher_background.xml`,
  `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
    <path android:fillColor="#FFFFFF" android:pathData="M0,0h108v108h-108z" />
</vector>
`,
);
await save(
  `${androidRes}/drawable-v24/ic_launcher_foreground.xml`,
  `<?xml version="1.0" encoding="utf-8"?>
<bitmap xmlns:android="http://schemas.android.com/apk/res/android"
    android:src="@mipmap/ic_launcher_foreground" android:gravity="center" />
`,
);

await mkdir(resolve(root, 'native/public'), { recursive: true });
await cp(resolve(root, 'public/logo'), resolve(root, 'native/public/logo'), { recursive: true });
console.log('Generated iOS and Android icons and launch screens from public/logo/512.png.');
