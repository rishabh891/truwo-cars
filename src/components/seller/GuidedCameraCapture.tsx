/**
 * Guided camera capture — immersive fullscreen.
 *
 * The viewfinder fills the entire screen. All chrome is overlaid:
 *   • top: back · slim progress bar · flip
 *   • bottom: floating blur card (phase · shot · prompt · tip) + shutter
 *   • preview: full-bleed image + retake/use action row
 *
 * The parent passes shotIndex / totalShots / phaseLabel so the camera owns
 * its full chrome — no stacked headers above it.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, spacing, text } from '@/theme';
import { PrimaryButton } from '@/components/PrimaryButton';

interface Props {
  shotKey: string;
  shotLabel: string;
  shotPrompt: string;
  shotTip?: string;
  phaseLabel: string;
  shotIndex: number;
  totalShots: number;
  capturedUri?: string;
  uploading?: boolean;
  onCapture: (uri: string) => void;
  onRedo?: () => void;
  onBack: () => void;
}

export function GuidedCameraCapture({
  shotKey,
  shotLabel,
  shotPrompt,
  shotTip,
  phaseLabel,
  shotIndex,
  totalShots,
  capturedUri,
  uploading,
  onCapture,
  onRedo,
  onBack,
}: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [previewUri, setPreviewUri] = useState<string | undefined>(undefined);
  const cameraRef = useRef<CameraView | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [captureError, setCaptureError] = useState<string | null>(null);

  useEffect(() => {
    setPreviewUri(undefined);
    setCaptureError(null);
  }, [shotKey]);

  const takeShot = useCallback(async () => {
    if (capturing) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (!cameraRef.current) {
      setCaptureError('camera not mounted yet — try again in a second');
      return;
    }
    if (!cameraReady) {
      setCaptureError('camera warming up — try again in a second');
      return;
    }
    setCapturing(true);
    setCaptureError(null);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.86,
        skipProcessing: true,
      });
      if (photo?.uri) {
        setPreviewUri(photo.uri);
      } else {
        setCaptureError('capture returned no image');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'capture failed';
      console.warn('[GuidedCameraCapture] takePictureAsync failed:', err);
      setCaptureError(msg);
    } finally {
      setCapturing(false);
    }
  }, [capturing, cameraReady]);

  const commit = () => {
    if (previewUri) onCapture(previewUri);
  };

  const redo = () => {
    setPreviewUri(undefined);
    onRedo?.();
  };

  if (!permission) {
    return (
      <View style={styles.state}>
        <ActivityIndicator color={colors.mint} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.state}>
        <Ionicons name="camera-outline" size={48} color={colors.mint} />
        <Text style={styles.permissionTitle}>camera access needed</Text>
        <Text style={styles.permissionBody}>
          truwo uses your camera to walk you through each inspection shot.
        </Text>
        <PrimaryButton
          label="allow camera"
          onPress={requestPermission}
          style={{ marginTop: spacing[5] }}
        />
      </SafeAreaView>
    );
  }

  const showPreview = Boolean(previewUri || capturedUri);
  const previewSource = previewUri ?? capturedUri!;
  const progress = Math.min(
    1,
    Math.max(0, (shotIndex + (showPreview ? 1 : 0)) / totalShots),
  );

  return (
    <View style={styles.root}>
      {showPreview ? (
        <Image
          source={{ uri: previewSource }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing={facing}
          onCameraReady={() => setCameraReady(true)}
          onMountError={(e) => {
            console.warn('[GuidedCameraCapture] camera mount error', e);
            setCaptureError('camera failed to start');
          }}
        />
      )}

      {/* Vignettes darken top/bottom so overlays are legible on any scene */}
      <View pointerEvents="none" style={styles.topVignette} />
      <View pointerEvents="none" style={styles.bottomVignette} />

      {/* Framing brackets on the live viewfinder only */}
      {!showPreview && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />
        </View>
      )}

      {/* Top overlay: back / progress / flip */}
      <SafeAreaView edges={['top']} style={styles.topBar} pointerEvents="box-none">
        <View style={styles.topRow}>
          <Pressable onPress={onBack} hitSlop={16} style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={22} color={colors.ink} />
          </Pressable>

          <View style={styles.progressWrap}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
            </View>
            <Text style={styles.progressCount}>
              {String(shotIndex + 1).padStart(2, '0')} / {String(totalShots).padStart(2, '0')}
              {'  ·  '}
              {phaseLabel}
            </Text>
          </View>

          <Pressable
            onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
            disabled={showPreview}
            hitSlop={16}
            style={[styles.iconBtn, showPreview && styles.iconBtnDisabled]}
          >
            <Ionicons
              name="camera-reverse-outline"
              size={22}
              color={showPreview ? colors.inkFaint : colors.ink}
            />
          </Pressable>
        </View>
      </SafeAreaView>

      {/* Bottom overlay: instruction card + controls */}
      <SafeAreaView edges={['bottom']} style={styles.bottomArea} pointerEvents="box-none">
        {!showPreview && (
          <BlurView intensity={40} tint="dark" style={styles.card}>
            <Text style={styles.phaseLabelText}>{phaseLabel}</Text>
            <Text style={styles.shotLabelText}>{shotLabel}</Text>
            <Text style={styles.prompt}>{shotPrompt}</Text>
            {shotTip ? (
              <View style={styles.tipRow}>
                <Ionicons name="bulb-outline" size={14} color={colors.mint} />
                <Text style={styles.tip}>{shotTip}</Text>
              </View>
            ) : null}
            {captureError ? (
              <View style={styles.tipRow}>
                <Ionicons name="alert-circle-outline" size={14} color={colors.danger} />
                <Text style={[styles.tip, { color: colors.danger }]}>{captureError}</Text>
              </View>
            ) : !cameraReady ? (
              <View style={styles.tipRow}>
                <ActivityIndicator size="small" color={colors.mint} />
                <Text style={styles.tip}>warming up camera…</Text>
              </View>
            ) : null}
          </BlurView>
        )}

        {showPreview ? (
          <View style={styles.previewActions}>
            <Pressable
              style={styles.retakeBtn}
              onPress={redo}
              disabled={uploading}
            >
              <Ionicons name="refresh" size={18} color={colors.ink} />
              <Text style={styles.retakeLabel}>retake</Text>
            </Pressable>
            <Pressable
              style={[styles.useBtn, uploading && styles.useBtnBusy]}
              onPress={commit}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator color={colors.paper} />
              ) : (
                <>
                  <Ionicons name="checkmark" size={20} color={colors.paper} />
                  <Text style={styles.useLabel}>use this shot</Text>
                </>
              )}
            </Pressable>
          </View>
        ) : (
          <View style={styles.shutterRow}>
            <Pressable
              style={styles.shutterOuter}
              onPress={takeShot}
              disabled={capturing}
              hitSlop={12}
            >
              <View style={styles.shutterInner}>
                {capturing ? <ActivityIndicator color={colors.paper} /> : null}
              </View>
            </Pressable>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[6],
    gap: spacing[3],
    backgroundColor: colors.paper,
  },
  permissionTitle: {
    fontFamily: text.heading.family,
    fontSize: text.heading.size,
    color: colors.ink,
    marginTop: spacing[3],
  },
  permissionBody: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    color: colors.inkSoft,
    textAlign: 'center',
    maxWidth: 320,
  },

  topVignette: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  bottomVignette: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 320,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },

  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: 'rgba(245,242,237,0.75)',
  },
  cornerTL: { top: 130, left: 32, borderTopWidth: 2, borderLeftWidth: 2 },
  cornerTR: { top: 130, right: 32, borderTopWidth: 2, borderRightWidth: 2 },
  cornerBL: { bottom: 300, left: 32, borderBottomWidth: 2, borderLeftWidth: 2 },
  cornerBR: { bottom: 300, right: 32, borderBottomWidth: 2, borderRightWidth: 2 },

  topBar: { position: 'absolute', top: 0, left: 0, right: 0 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    gap: spacing[3],
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnDisabled: { opacity: 0.35 },
  progressWrap: { flex: 1, gap: 6 },
  progressTrack: {
    height: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(245,242,237,0.18)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.mint,
    borderRadius: 999,
  },
  progressCount: {
    fontFamily: text.label.family,
    fontSize: 10,
    letterSpacing: 1.4,
    color: colors.inkSoft,
    textAlign: 'center',
    textTransform: 'uppercase',
  },

  bottomArea: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
    gap: spacing[4],
  },
  card: {
    padding: spacing[4],
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    gap: spacing[2],
    backgroundColor: 'rgba(10,10,10,0.35)',
  },
  phaseLabelText: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.4,
    color: colors.mint,
    textTransform: 'uppercase',
  },
  shotLabelText: {
    fontFamily: text.heading.family,
    fontSize: 22,
    color: colors.ink,
  },
  prompt: {
    fontFamily: text.bodySm.family,
    fontSize: text.bodySm.size,
    lineHeight: text.bodySm.lineHeight,
    color: colors.inkSoft,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: spacing[1],
  },
  tip: {
    fontFamily: text.meta.family,
    fontSize: text.meta.size,
    color: colors.inkMuted,
    flex: 1,
  },

  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[3],
  },
  shutterOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 4,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  shutterInner: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewActions: {
    flexDirection: 'row',
    gap: spacing[3],
    paddingVertical: spacing[3],
  },
  retakeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    paddingVertical: spacing[4],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  retakeLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.ink,
    textTransform: 'uppercase',
  },
  useBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    paddingVertical: spacing[4],
    borderRadius: radius.md,
    backgroundColor: colors.mint,
  },
  useBtnBusy: { opacity: 0.7 },
  useLabel: {
    fontFamily: text.label.family,
    fontSize: text.label.size,
    letterSpacing: 1.2,
    color: colors.paper,
    textTransform: 'uppercase',
  },
});
