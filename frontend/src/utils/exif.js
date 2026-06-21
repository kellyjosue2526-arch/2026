function readAscii(view, offset, count) {
  let value = '';
  for (let i = 0; i < count; i += 1) {
    const charCode = view.getUint8(offset + i);
    if (charCode === 0) break;
    value += String.fromCharCode(charCode);
  }
  return value.trim();
}

function readRational(view, offset, littleEndian) {
  const numerator = view.getUint32(offset, littleEndian);
  const denominator = view.getUint32(offset + 4, littleEndian);
  return denominator ? numerator / denominator : 0;
}

function isValidOffset(view, offset, byteLength = 1) {
  return offset >= 0 && offset + byteLength <= view.byteLength;
}

function exifTypeSize(type) {
  const sizes = {
    1: 1, // BYTE
    2: 1, // ASCII
    3: 2, // SHORT
    4: 4, // LONG
    5: 8, // RATIONAL
    7: 1, // UNDEFINED
    9: 4, // SLONG
    10: 8, // SRATIONAL
  };
  return sizes[type] || 1;
}

function readCoordinate(view, entry, littleEndian) {
  if (!entry || entry.type !== 5 || entry.count < 3 || !isValidOffset(view, entry.valueStart, 24)) {
    return null;
  }

  const degrees = readRational(view, entry.valueStart, littleEndian);
  const minutes = readRational(view, entry.valueStart + 8, littleEndian);
  const seconds = readRational(view, entry.valueStart + 16, littleEndian);
  const coordinate = degrees + minutes / 60 + seconds / 3600;

  return Number.isFinite(coordinate) ? coordinate : null;
}

function applyCoordinateRef(value, ref) {
  const normalizedRef = ref.trim().toUpperCase().charAt(0);
  return normalizedRef === 'S' || normalizedRef === 'W' || normalizedRef === 'O' ? -value : value;
}

function parseIfd(view, tiffStart, ifdOffset, littleEndian) {
  const entries = {};
  if (!isValidOffset(view, tiffStart + ifdOffset, 2)) return entries;

  const entryCount = view.getUint16(tiffStart + ifdOffset, littleEndian);

  for (let i = 0; i < entryCount; i += 1) {
    const entryOffset = tiffStart + ifdOffset + 2 + i * 12;
    if (!isValidOffset(view, entryOffset, 12)) break;

    const tag = view.getUint16(entryOffset, littleEndian);
    const type = view.getUint16(entryOffset + 2, littleEndian);
    const count = view.getUint32(entryOffset + 4, littleEndian);
    const valueOffset = entryOffset + 8;
    const rawValue = view.getUint32(valueOffset, littleEndian);
    const totalBytes = exifTypeSize(type) * count;
    const valueStart = totalBytes <= 4 ? valueOffset : tiffStart + rawValue;

    if (isValidOffset(view, valueStart, Math.max(1, totalBytes))) {
      entries[tag] = { type, count, valueStart, rawValue, totalBytes };
    }
  }

  return entries;
}

export async function readImageMetadata(file) {
  if (!file || (file.type && !['image/jpeg', 'image/jpg'].includes(file.type))) {
    return { hasExif: false };
  }

  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);

  if (view.getUint16(0) !== 0xffd8) {
    return { hasExif: false };
  }

  let offset = 2;
  while (isValidOffset(view, offset, 4)) {
    const marker = view.getUint16(offset);
    const length = view.getUint16(offset + 2);

    if (length < 2 || !isValidOffset(view, offset + 2, length)) {
      break;
    }

    if (marker === 0xffe1 && readAscii(view, offset + 4, 6) === 'Exif') {
      const tiffStart = offset + 10;
      const endian = readAscii(view, tiffStart, 2);
      if (endian !== 'II' && endian !== 'MM') return { hasExif: false };

      const littleEndian = endian === 'II';
      if (view.getUint16(tiffStart + 2, littleEndian) !== 42) return { hasExif: false };

      const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);
      const ifd = parseIfd(view, tiffStart, firstIfdOffset, littleEndian);

      const makeEntry = ifd[0x010f];
      const modelEntry = ifd[0x0110];
      const gpsEntry = ifd[0x8825];

      const metadata = {
        hasExif: true,
        cameraMake: makeEntry ? readAscii(view, makeEntry.valueStart, makeEntry.count) : '',
        cameraModel: modelEntry ? readAscii(view, modelEntry.valueStart, modelEntry.count) : '',
        deviceType: 'Desconocido',
      };

      const makeModel = `${metadata.cameraMake} ${metadata.cameraModel}`.toLowerCase();
      if (makeModel.includes('apple') || makeModel.includes('iphone')) metadata.deviceType = 'iPhone';
      if (makeModel.includes('samsung') || makeModel.includes('xiaomi') || makeModel.includes('huawei') || makeModel.includes('google') || makeModel.includes('android')) {
        metadata.deviceType = 'Android';
      }

      if (gpsEntry) {
        const gpsIfd = parseIfd(view, tiffStart, gpsEntry.rawValue, littleEndian);
        const latRef = gpsIfd[0x0001] ? readAscii(view, gpsIfd[0x0001].valueStart, gpsIfd[0x0001].count) : '';
        const latEntry = gpsIfd[0x0002];
        const lngRef = gpsIfd[0x0003] ? readAscii(view, gpsIfd[0x0003].valueStart, gpsIfd[0x0003].count) : '';
        const lngEntry = gpsIfd[0x0004];

        if (latEntry && lngEntry) {
          const lat = readCoordinate(view, latEntry, littleEndian);
          const lng = readCoordinate(view, lngEntry, littleEndian);

          if (lat !== null && lng !== null) {
            const signedLat = applyCoordinateRef(lat, latRef);
            const signedLng = applyCoordinateRef(lng, lngRef);

            if (Math.abs(signedLat) <= 90 && Math.abs(signedLng) <= 180) {
              metadata.location = { lat: signedLat, lng: signedLng };
            }
          }
        }
      }

      return metadata;
    }

    offset += 2 + length;
  }

  return { hasExif: false };
}
