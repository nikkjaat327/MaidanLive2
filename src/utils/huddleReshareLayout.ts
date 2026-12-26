export interface ReshareTransform {
  scale: number;
  panX: number;
  panY: number;
}

export interface ReshareMediaRect {
  baseWidth: number;
  baseHeight: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface ReshareAttributionPos {
  top: number;
  left: number;
  right: number;
  isAnchoredToSafeCorner: boolean;
}

export function computeReshareLayerLayout(params: {
  stageWidth: number;
  stageHeight: number;
  mediaWidth?: number | null;
  mediaHeight?: number | null;
  aspectRatio?: string;
  transform: ReshareTransform;
  safeTop?: number;
  safeBottom?: number;
  safeSide?: number;
  badgeInset?: number;
}): {
  rect: ReshareMediaRect;
  attribution: ReshareAttributionPos;
} {
  const stageW = Math.max(120, params.stageWidth || 390);
  const stageH = Math.max(200, params.stageHeight || 680);
  const safeTop = params.safeTop ?? 64;
  const safeBottom = params.safeBottom ?? 72;
  const safeSide = params.safeSide ?? 14;
  const badgeInset = params.badgeInset ?? 10;

  let natRatio = 9 / 16;
  if (params.mediaWidth && params.mediaHeight && params.mediaWidth > 0 && params.mediaHeight > 0) {
    natRatio = params.mediaWidth / params.mediaHeight;
  } else if (params.aspectRatio === '1:1') {
    natRatio = 1;
  } else if (params.aspectRatio === '4:5') {
    natRatio = 4 / 5;
  } else if (params.aspectRatio === '16:9') {
    natRatio = 16 / 9;
  }
  natRatio = Math.max(0.42, Math.min(2.2, natRatio));

  // Default fitted card box (Instagram Add-to-Story balanced proportion)
  const maxBoxW = stageW * 0.84;
  const maxBoxH = Math.max(120, (stageH - safeTop - safeBottom) * 0.9);
  let baseWidth = maxBoxW;
  let baseHeight = baseWidth / natRatio;
  if (baseHeight > maxBoxH) {
    baseHeight = maxBoxH;
    baseWidth = baseHeight * natRatio;
  }

  const scale = Math.max(0.4, Math.min(3.5, params.transform.scale || 1));
  const width = baseWidth * scale;
  const height = baseHeight * scale;
  const centerX = stageW / 2 + ((params.transform.panX || 0) / 100) * stageW;
  const centerY = stageH / 2 + ((params.transform.panY || 0) / 100) * stageH;

  const left = centerX - width / 2;
  const top = centerY - height / 2;
  const right = left + width;
  const bottom = top + height;

  // Desired badge placement: inside top-left corner of the media preview
  const desiredTop = top + badgeInset;
  const desiredLeft = left + badgeInset;
  const desiredRight = stageW - right + badgeInset;

  const minTop = safeTop;
  const maxTop = Math.max(safeTop, stageH - safeBottom - 36);
  const minLeft = safeSide;
  const maxLeft = Math.max(safeSide, stageW - safeSide - 110);
  const minRight = safeSide;
  const maxRight = Math.max(safeSide, stageW - safeSide - 110);

  const clampedTop = Math.min(maxTop, Math.max(minTop, desiredTop));
  const clampedLeft = Math.min(maxLeft, Math.max(minLeft, desiredLeft));
  const clampedRight = Math.min(maxRight, Math.max(minRight, desiredRight));

  const isAnchoredToSafeCorner =
    desiredTop < minTop || desiredLeft < minLeft || desiredTop > maxTop || desiredLeft > maxLeft;

  return {
    rect: {
      baseWidth,
      baseHeight,
      left,
      top,
      right,
      bottom,
      width,
      height,
    },
    attribution: {
      top: clampedTop,
      left: clampedLeft,
      right: clampedRight,
      isAnchoredToSafeCorner,
    },
  };
}
