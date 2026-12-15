export interface ImageQualityReport {
  width: number;
  height: number;
  meanLuminance: number;
  qualityStatus: 'good' | 'fair' | 'needs_retake';
  qualityNotes: string;
}

export interface LabSkinSample {
  sampledHex: string;
  lab: { l: number; a: number; b: number };
  summary: string;
}

function rgbToXyz(r: number, g: number, b: number): [number, number, number] {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const rl = toLinear(r);
  const gl = toLinear(g);
  const bl = toLinear(b);
  return [
    (rl * 0.4124 + gl * 0.3576 + bl * 0.1805) * 100,
    (rl * 0.2126 + gl * 0.7152 + bl * 0.0722) * 100,
    (rl * 0.0193 + gl * 0.1192 + bl * 0.9505) * 100,
  ];
}

function rgbToLab(r: number, g: number, b: number): { l: number; a: number; b: number } {
  const [x, y, z] = rgbToXyz(r, g, b);
  const refX = 95.047;
  const refY = 100.0;
  const refZ = 108.883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x / refX);
  const fy = f(y / refY);
  const fz = f(z / refZ);
  return {
    l: Math.round(116 * fy - 16),
    a: Math.round(500 * (fx - fy)),
    b: Math.round(200 * (fy - fz)),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const hex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`.toUpperCase();
}

export async function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export async function analyzeImageLocally(
  dataUrl: string,
  kind: 'face' | 'body' | 'garment'
): Promise<{ quality: ImageQualityReport; labSample?: LabSkinSample }> {
  const img = new Image();
  img.src = dataUrl;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Could not decode image dimensions.'));
  });

  const canvas = document.createElement('canvas');
  const maxDim = 256;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  canvas.width = Math.max(32, Math.round(img.width * scale));
  canvas.height = Math.max(32, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      quality: {
        width: img.width,
        height: img.height,
        meanLuminance: 128,
        qualityStatus: 'good',
        qualityNotes: 'Image loaded successfully.',
      },
    };
  }

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

  let lumSum = 0;
  const totalPixels = data.length / 4;
  for (let i = 0; i < data.length; i += 4) {
    lumSum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  const meanLuminance = Math.round(lumSum / Math.max(1, totalPixels));

  let qualityStatus: 'good' | 'fair' | 'needs_retake' = 'good';
  const issues: string[] = [];

  if (img.width < 320 || img.height < 320) {
    qualityStatus = 'needs_retake';
    issues.push('Resolution is low; aim for at least 512px.');
  }
  if (meanLuminance < 48) {
    qualityStatus = qualityStatus === 'needs_retake' ? 'needs_retake' : 'fair';
    issues.push('Lighting appears dim; natural front light gives clearer estimates.');
  } else if (meanLuminance > 228) {
    qualityStatus = qualityStatus === 'needs_retake' ? 'needs_retake' : 'fair';
    issues.push('Photo appears overexposed; softer indirect daylight works best.');
  }

  const quality: ImageQualityReport = {
    width: img.width,
    height: img.height,
    meanLuminance,
    qualityStatus,
    qualityNotes:
      issues.length > 0
        ? issues.join(' ')
        : `Clear resolution (${img.width}x${img.height}px) and balanced illumination.`,
  };

  if (kind !== 'face') {
    return { quality };
  }

  // Center-region K-Means (k=3) sampling in RGB converted to LAB
  const x0 = Math.floor(canvas.width * 0.34);
  const x1 = Math.floor(canvas.width * 0.66);
  const y0 = Math.floor(canvas.height * 0.3);
  const y1 = Math.floor(canvas.height * 0.65);

  const samples: Array<[number, number, number]> = [];
  for (let y = y0; y < y1; y += 2) {
    for (let x = x0; x < x1; x += 2) {
      const idx = (y * canvas.width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Filter extreme dark hair/shadow or pure specular highlights
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum > 45 && lum < 235 && r >= g * 0.9 && r >= b * 0.85) {
        samples.push([r, g, b]);
      }
    }
  }

  if (samples.length < 10) {
    return { quality };
  }

  // Run lightweight 3-cluster K-Means for dominant skin swatch
  let centroids: Array<[number, number, number]> = [
    samples[0],
    samples[Math.floor(samples.length / 2)],
    samples[samples.length - 1],
  ];

  let largestCluster: Array<[number, number, number]> = samples;
  for (let iter = 0; iter < 6; iter++) {
    const clusters: Array<Array<[number, number, number]>> = [[], [], []];
    for (const px of samples) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < 3; c++) {
        const dr = px[0] - centroids[c][0];
        const dg = px[1] - centroids[c][1];
        const db = px[2] - centroids[c][2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = c;
        }
      }
      clusters[bestIdx].push(px);
    }
    centroids = clusters.map((cl, idx) => {
      if (cl.length === 0) return centroids[idx];
      const sum = cl.reduce(
        (acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]],
        [0, 0, 0]
      );
      return [sum[0] / cl.length, sum[1] / cl.length, sum[2] / cl.length];
    });
    largestCluster = clusters.sort((a, b) => b.length - a.length)[0];
  }

  const avg = largestCluster.reduce(
    (acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]],
    [0, 0, 0]
  );
  const rAvg = avg[0] / largestCluster.length;
  const gAvg = avg[1] / largestCluster.length;
  const bAvg = avg[2] / largestCluster.length;

  const sampledHex = rgbToHex(rAvg, gAvg, bAvg);
  const lab = rgbToLab(rAvg, gAvg, bAvg);

  return {
    quality,
    labSample: {
      sampledHex,
      lab,
      summary: `CIELAB L*=${lab.l}, a*=${lab.a}, b*=${lab.b}`,
    },
  };
}
