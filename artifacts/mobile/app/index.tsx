import { Feather, Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useMusic, type Track } from '@/contexts/MusicContext';

type LibraryView = 'library' | 'favorites' | 'queue';

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${remainder.toString().padStart(2, '0')}`;
}

function LibraryTrackRow({
  track,
  index,
  isCurrent,
  isFavorite,
  onPlay,
  onFavorite,
  onQueue,
}: {
  track: Track;
  index: number;
  isCurrent: boolean;
  isFavorite: boolean;
  onPlay: () => void;
  onFavorite: () => void;
  onQueue: () => void;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.trackRow,
        {
          backgroundColor: isCurrent ? colors.accent : 'transparent',
          borderColor: isCurrent ? colors.accent : 'transparent',
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Play ${track.title}`}
        onPress={onPlay}
        style={styles.trackMain}
        testID={`track-${track.id}`}
      >
        <View style={[styles.trackNumber, { backgroundColor: colors.card }]}>
          {isCurrent ? (
            <Feather name="volume-2" size={17} color={colors.primary} />
          ) : (
            <Text style={[styles.trackNumberText, { color: colors.mutedForeground }]}>
              {String(index + 1).padStart(2, '0')}
            </Text>
          )}
        </View>
        <View style={styles.trackCopy}>
          <Text
            numberOfLines={1}
            style={[
              styles.trackTitle,
              { color: isCurrent ? colors.primary : colors.foreground },
            ]}
          >
            {track.title}
          </Text>
          <Text numberOfLines={1} style={[styles.trackArtist, { color: colors.mutedForeground }]}>
            {track.artist}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isFavorite ? `Remove ${track.title} from favorites` : `Add ${track.title} to favorites`}
        onPress={onFavorite}
        hitSlop={8}
        style={styles.rowIconButton}
        testID={`favorite-${track.id}`}
      >
        <Ionicons
          name={isFavorite ? 'heart' : 'heart-outline'}
          size={19}
          color={isFavorite ? colors.primary : colors.mutedForeground}
        />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add ${track.title} to queue`}
        onPress={onQueue}
        hitSlop={8}
        style={styles.rowIconButton}
        testID={`queue-${track.id}`}
      >
        <Feather name="plus" size={19} color={colors.mutedForeground} />
      </Pressable>
    </View>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    tracks,
    favorites,
    queueIds,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    isLoaded,
    isLoading,
    isImporting,
    error,
    notice,
    view,
    setView,
    importTracks,
    playTrack,
    togglePlayback,
    skipNext,
    skipPrevious,
    seekTo,
    toggleFavorite,
    addToQueue,
    clearQueue,
    clearMessages,
  } = useMusic();
  const [search, setSearch] = useState('');
  const [progressWidth, setProgressWidth] = useState(0);
  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  const visibleTracks = useMemo(() => {
    let selected: Track[];
    if (view === 'favorites') {
      selected = tracks.filter((track) => favorites.includes(track.id));
    } else if (view === 'queue') {
      selected = queueIds
        .map((id) => tracks.find((track) => track.id === id))
        .filter((track): track is Track => track !== undefined);
    } else {
      selected = tracks;
    }
    const normalizedSearch = search.trim().toLowerCase();
    return normalizedSearch
      ? selected.filter(
          (track) =>
            track.title.toLowerCase().includes(normalizedSearch) ||
            track.artist.toLowerCase().includes(normalizedSearch),
        )
      : selected;
  }, [favorites, queueIds, search, tracks, view]);

  const playFromVisibleList = (track: Track) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    playTrack(track, visibleTracks);
  };

  const topPadding = Platform.OS === 'web' ? Math.max(insets.top, 67) : 0;
  const bottomPadding = Platform.OS === 'web' ? 34 : Math.max(insets.bottom, 12);
  const heading =
    view === 'favorites' ? 'Your favorites' : view === 'queue' ? 'Up next' : 'Your library';
  const emptyMessage =
    view === 'favorites'
      ? 'Tap the heart beside a track to save it here.'
      : view === 'queue'
        ? 'Add a track with the plus button to build your queue.'
        : 'Pick audio files from your device to get started.';

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.safeArea,
        {
          backgroundColor: colors.background,
          paddingTop: topPadding,
          paddingBottom: Platform.OS === 'web' ? bottomPadding : 0,
        },
      ]}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.keyboardView}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: bottomPadding + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.brand}>
              <View style={[styles.brandMark, { backgroundColor: colors.primary }]}>
                <Feather name="disc" size={20} color={colors.primaryForeground} />
              </View>
              <View>
                <Text style={[styles.brandName, { color: colors.foreground }]}>POCKET PLAYER</Text>
                <Text style={[styles.brandCaption, { color: colors.mutedForeground }]}>
                  YOUR MUSIC, ON YOUR TERMS
                </Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Import music"
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                void importTracks();
              }}
              disabled={isImporting}
              style={[styles.addButton, { backgroundColor: colors.primary }]}
              testID="import-music"
            >
              {isImporting ? (
                <ActivityIndicator size="small" color={colors.primaryForeground} />
              ) : (
                <Feather name="plus" size={23} color={colors.primaryForeground} />
              )}
            </Pressable>
          </View>

          <View style={styles.intro}>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>A LITTLE SPACE FOR SOUND</Text>
            <Text style={[styles.headline, { color: colors.foreground }]}>
              Keep the{'\n'}good stuff close.
            </Text>
            <Text style={[styles.subheading, { color: colors.mutedForeground }]}>
              Your tracks stay on your device. No feeds, no fuss.
            </Text>
          </View>

          <View style={[styles.playerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.playerTopline}>
              <View style={styles.nowPlayingLabel}>
                <View
                  style={[
                    styles.liveDot,
                    { backgroundColor: currentTrack ? colors.primary : colors.mutedForeground },
                  ]}
                />
                <Text style={[styles.eyebrow, { color: colors.mutedForeground }]}>
                  {currentTrack ? (isPlaying ? 'NOW PLAYING' : 'READY WHEN YOU ARE') : 'YOUR PLAYER'}
                </Text>
              </View>
              <Feather name="more-horizontal" size={20} color={colors.mutedForeground} />
            </View>

            <View style={styles.playerMain}>
              <View style={[styles.artwork, { backgroundColor: colors.secondary }]}>
                <Image
                  source={require('../assets/images/icon.png')}
                  contentFit="cover"
                  style={styles.artworkImage}
                  accessibilityLabel="Pocket Player record artwork"
                />
              </View>
              <View style={styles.nowPlayingCopy}>
                <Text numberOfLines={2} style={[styles.nowPlayingTitle, { color: colors.foreground }]}>
                  {currentTrack?.title ?? 'Nothing playing yet'}
                </Text>
                <Text numberOfLines={1} style={[styles.nowPlayingArtist, { color: colors.mutedForeground }]}>
                  {currentTrack?.artist ?? 'Choose a track from your library'}
                </Text>
                {currentTrack ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      favorites.includes(currentTrack.id)
                        ? 'Remove now playing from favorites'
                        : 'Add now playing to favorites'
                    }
                    onPress={() => toggleFavorite(currentTrack.id)}
                    hitSlop={8}
                    style={styles.nowPlayingFavorite}
                  >
                    <Ionicons
                      name={favorites.includes(currentTrack.id) ? 'heart' : 'heart-outline'}
                      size={19}
                      color={favorites.includes(currentTrack.id) ? colors.primary : colors.mutedForeground}
                    />
                    <Text style={[styles.favoriteLabel, { color: colors.mutedForeground }]}>
                      {favorites.includes(currentTrack.id) ? 'SAVED' : 'SAVE TRACK'}
                    </Text>
                  </Pressable>
                ) : (
                  <Text style={[styles.formatHint, { color: colors.mutedForeground }]}>
                    MP3 · M4A · WAV
                  </Text>
                )}
              </View>
            </View>

            <Pressable
              accessibilityRole="adjustable"
              accessibilityLabel="Seek through current track"
              onLayout={(event) => setProgressWidth(event.nativeEvent.layout.width)}
              onPress={(event) => {
                if (progressWidth > 0 && duration > 0) {
                  seekTo((event.nativeEvent.locationX / progressWidth) * duration);
                }
              }}
              style={[styles.progressTrack, { backgroundColor: colors.secondary }]}
              testID="track-progress"
            >
              <View
                style={[
                  styles.progressFill,
                  { backgroundColor: colors.primary, width: `${progress * 100}%` },
                ]}
              />
            </Pressable>
            <View style={styles.timeRow}>
              <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
                {formatTime(currentTime)}
              </Text>
              <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
                {formatTime(duration)}
              </Text>
            </View>

            <View style={styles.transport}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous track"
                onPress={skipPrevious}
                hitSlop={10}
                style={styles.transportSide}
                testID="previous-track"
              >
                <Feather name="skip-back" size={23} color={colors.foreground} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
                onPress={togglePlayback}
                disabled={!currentTrack}
                style={[
                  styles.playButton,
                  {
                    backgroundColor: currentTrack ? colors.primary : colors.secondary,
                    opacity: currentTrack ? 1 : 0.72,
                  },
                ]}
                testID="play-pause"
              >
                <Feather
                  name={isPlaying ? 'pause' : 'play'}
                  size={23}
                  color={currentTrack ? colors.primaryForeground : colors.mutedForeground}
                  style={!isPlaying ? { marginLeft: 3 } : undefined}
                />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next track"
                onPress={skipNext}
                hitSlop={10}
                style={styles.transportSide}
                testID="next-track"
              >
                <Feather name="skip-forward" size={23} color={colors.foreground} />
              </Pressable>
              <Text style={[styles.queueCount, { color: colors.mutedForeground }]}>
                {isLoaded && currentTrack ? 'READY' : ''}
              </Text>
            </View>
          </View>

          <View style={styles.libraryHeader}>
            <View style={styles.libraryHeading}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{heading}</Text>
              <Text style={[styles.trackCount, { color: colors.mutedForeground }]}>
                {view === 'queue' ? queueIds.length : view === 'favorites' ? favorites.length : tracks.length}{' '}
                {view === 'queue' || view === 'favorites' ? 'saved' : tracks.length === 1 ? 'track' : 'tracks'}
              </Text>
            </View>
            {view === 'queue' && queueIds.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                onPress={clearQueue}
                hitSlop={8}
                style={styles.textAction}
              >
                <Text style={[styles.textActionLabel, { color: colors.primary }]}>Clear</Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => void importTracks()}
                disabled={isImporting}
                style={styles.importLink}
                testID="import-library"
              >
                <Feather name="folder-plus" size={17} color={colors.primary} />
                <Text style={[styles.textActionLabel, { color: colors.primary }]}>Add music</Text>
              </Pressable>
            )}
          </View>

          <View style={[styles.segmented, { backgroundColor: colors.secondary }]}>
            {(['library', 'favorites', 'queue'] as LibraryView[]).map((item) => {
              const active = view === item;
              return (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setView(item);
                    clearMessages();
                  }}
                  style={[
                    styles.segment,
                    active && { backgroundColor: colors.card, shadowColor: colors.foreground },
                  ]}
                  testID={`view-${item}`}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      { color: active ? colors.foreground : colors.mutedForeground },
                    ]}
                  >
                    {item === 'library' ? 'All music' : item === 'favorites' ? 'Favorites' : 'Queue'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="search" size={17} color={colors.mutedForeground} />
            <TextInput
              accessibilityLabel="Search music"
              value={search}
              onChangeText={setSearch}
              placeholder="Find a track or artist"
              placeholderTextColor={colors.mutedForeground}
              returnKeyType="search"
              autoCapitalize="none"
              style={[styles.searchInput, { color: colors.foreground }]}
              testID="search-music"
            />
            {search.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setSearch('')}
                hitSlop={8}
              >
                <Feather name="x-circle" size={18} color={colors.mutedForeground} />
              </Pressable>
            ) : null}
          </View>

          {error || notice ? (
            <Pressable
              accessibilityRole="button"
              onPress={clearMessages}
              style={[
                styles.messageBox,
                {
                  backgroundColor: error ? colors.accent : colors.card,
                  borderColor: error ? colors.primary : colors.border,
                },
              ]}
            >
              <Feather
                name={error ? 'alert-circle' : 'check-circle'}
                size={17}
                color={error ? colors.primary : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.messageText,
                  { color: error ? colors.accentForeground : colors.mutedForeground },
                ]}
              >
                {error ?? notice}
              </Text>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </Pressable>
          ) : null}

          {isLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.primary} />
              <Text style={[styles.emptyCaption, { color: colors.mutedForeground }]}>
                Opening your library…
              </Text>
            </View>
          ) : visibleTracks.length > 0 ? (
            <View>
              {visibleTracks.map((track, index) => (
                <React.Fragment key={track.id}>
                  {index > 0 ? (
                    <View style={[styles.rowSeparator, { backgroundColor: colors.border }]} />
                  ) : null}
                  <LibraryTrackRow
                    track={track}
                    index={index}
                    isCurrent={track.id === currentTrack?.id}
                    isFavorite={favorites.includes(track.id)}
                    onPlay={() => playFromVisibleList(track)}
                    onFavorite={() => toggleFavorite(track.id)}
                    onQueue={() => addToQueue(track)}
                  />
                </React.Fragment>
              ))}
            </View>
          ) : (
            <View style={[styles.emptyState, { borderColor: colors.border, backgroundColor: colors.card }]}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.secondary }]}>
                <Feather
                  name={view === 'favorites' ? 'heart' : view === 'queue' ? 'list' : 'music'}
                  size={22}
                  color={colors.primary}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                {search ? 'No matches found' : view === 'library' ? 'Start with a song' : 'Nothing here yet'}
              </Text>
              <Text style={[styles.emptyCaption, { color: colors.mutedForeground }]}>
                {search ? 'Try a different title or artist.' : emptyMessage}
              </Text>
              {view === 'library' && !search ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void importTracks()}
                  disabled={isImporting}
                  style={[styles.emptyButton, { backgroundColor: colors.primary }]}
                  testID="empty-import"
                >
                  <Feather name="folder-plus" size={17} color={colors.primaryForeground} />
                  <Text style={[styles.emptyButtonLabel, { color: colors.primaryForeground }]}>
                    {isImporting ? 'Opening files…' : 'Choose audio files'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}

          <Text style={[styles.privacyNote, { color: colors.mutedForeground }]}>
            <Feather name="shield" size={12} color={colors.mutedForeground} /> Your music stays on this device.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  keyboardView: { flex: 1 },
  scrollContent: { paddingHorizontal: 22, paddingTop: 12, gap: 18 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  brandMark: { width: 39, height: 39, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  brandName: { fontSize: 12, fontWeight: '700', letterSpacing: 1.7 },
  brandCaption: { fontSize: 9, fontWeight: '600', letterSpacing: 1.1, marginTop: 3 },
  addButton: { width: 43, height: 43, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  intro: { gap: 7, paddingTop: 2 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.45 },
  headline: { fontSize: 34, fontWeight: '700', letterSpacing: -1.5, lineHeight: 37 },
  subheading: { fontSize: 13, lineHeight: 19 },
  playerCard: { borderWidth: 1, borderRadius: 22, padding: 16, gap: 14 },
  playerTopline: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  nowPlayingLabel: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  playerMain: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  artwork: { width: 81, height: 81, borderRadius: 17, overflow: 'hidden' },
  artworkImage: { width: '100%', height: '100%' },
  nowPlayingCopy: { flex: 1, justifyContent: 'center', minHeight: 80 },
  nowPlayingTitle: { fontSize: 17, lineHeight: 22, fontWeight: '700' },
  nowPlayingArtist: { fontSize: 12, marginTop: 4 },
  nowPlayingFavorite: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 9 },
  favoriteLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  formatHint: { fontSize: 10, marginTop: 9, letterSpacing: 0.6 },
  progressTrack: { height: 5, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -9 },
  timeText: { fontSize: 10, fontVariant: ['tabular-nums'] },
  transport: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 29, marginTop: -2 },
  transportSide: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  playButton: { width: 49, height: 49, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  queueCount: { position: 'absolute', right: 0, fontSize: 8, fontWeight: '700', letterSpacing: 1 },
  libraryHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  libraryHeading: { gap: 3 },
  sectionTitle: { fontSize: 21, fontWeight: '700', letterSpacing: -0.5 },
  trackCount: { fontSize: 11 },
  importLink: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5 },
  textAction: { paddingVertical: 5 },
  textActionLabel: { fontSize: 12, fontWeight: '700' },
  segmented: { flexDirection: 'row', borderRadius: 15, padding: 4, gap: 4 },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 12 },
  segmentLabel: { fontSize: 11, fontWeight: '600' },
  searchBox: {
    height: 47,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
  },
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 0 },
  messageBox: { minHeight: 44, borderRadius: 13, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 9 },
  messageText: { flex: 1, fontSize: 11, lineHeight: 16 },
  trackRow: { minHeight: 63, flexDirection: 'row', alignItems: 'center', borderRadius: 15, borderWidth: 1, paddingHorizontal: 7 },
  trackMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 60 },
  trackNumber: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  trackNumberText: { fontSize: 10, fontWeight: '600', fontVariant: ['tabular-nums'] },
  trackCopy: { flex: 1, gap: 3 },
  trackTitle: { fontSize: 13, fontWeight: '600' },
  trackArtist: { fontSize: 10 },
  rowIconButton: { width: 35, height: 42, alignItems: 'center', justifyContent: 'center' },
  rowSeparator: { height: StyleSheet.hairlineWidth, marginHorizontal: 8 },
  emptyState: { minHeight: 196, borderWidth: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 21 },
  emptyIcon: { width: 47, height: 47, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptyCaption: { fontSize: 11, lineHeight: 17, marginTop: 5, textAlign: 'center' },
  emptyButton: { minHeight: 41, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 13, paddingHorizontal: 14, marginTop: 15 },
  emptyButtonLabel: { fontSize: 11, fontWeight: '700' },
  loading: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, gap: 10 },
  privacyNote: { fontSize: 10, textAlign: 'center', marginTop: 1 },
});
