import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';

export type Track = {
  id: string;
  title: string;
  artist: string;
  fileName: string;
  uri: string;
};

type ViewName = 'library' | 'favorites' | 'queue';

type StoredMusic = {
  tracks: Track[];
  favorites: string[];
  queueIds: string[];
  currentTrackId: string | null;
};

type MusicContextValue = {
  tracks: Track[];
  favorites: string[];
  queueIds: string[];
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isLoaded: boolean;
  isLoading: boolean;
  isImporting: boolean;
  error: string | null;
  notice: string | null;
  view: ViewName;
  setView: (view: ViewName) => void;
  importTracks: () => Promise<void>;
  playTrack: (track: Track, queue?: Track[]) => void;
  togglePlayback: () => void;
  skipNext: () => void;
  skipPrevious: () => void;
  seekTo: (seconds: number) => void;
  toggleFavorite: (trackId: string) => void;
  addToQueue: (track: Track) => void;
  clearQueue: () => void;
  clearMessages: () => void;
};

const STORAGE_KEY = 'pocket-player.library.v1';
const MusicContext = createContext<MusicContextValue | null>(null);
const webServerValue: MusicContextValue = {
  tracks: [],
  favorites: [],
  queueIds: [],
  currentTrack: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  isLoaded: false,
  isLoading: true,
  isImporting: false,
  error: null,
  notice: null,
  view: 'library',
  setView: () => {},
  importTracks: async () => {},
  playTrack: () => {},
  togglePlayback: () => {},
  skipNext: () => {},
  skipPrevious: () => {},
  seekTo: () => {},
  toggleFavorite: () => {},
  addToQueue: () => {},
  clearQueue: () => {},
  clearMessages: () => {},
};

function makeId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function trackDetails(fileName: string) {
  const title = fileName.replace(/\.[^/.]+$/, '').trim() || 'Untitled track';
  const separator = title.indexOf(' - ');
  if (separator > 0) {
    return {
      title: title.slice(separator + 3).trim() || title,
      artist: title.slice(0, separator).trim() || 'Local audio',
    };
  }
  return { title, artist: 'Local audio' };
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const [isClientReady, setIsClientReady] = useState(Platform.OS !== 'web');

  useEffect(() => {
    setIsClientReady(true);
  }, []);

  if (!isClientReady) {
    return <MusicContext.Provider value={webServerValue}>{children}</MusicContext.Provider>;
  }

  return <MusicProviderInner>{children}</MusicProviderInner>;
}

function MusicProviderInner({ children }: { children: ReactNode }) {
  const player = useAudioPlayer(null, { updateInterval: 300 });
  const status = useAudioPlayerStatus(player);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [view, setView] = useState<ViewName>('library');
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);
  const finishedTrackRef = useRef<string | null>(null);

  useEffect(() => {
    void setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch(() => {
      setError('Audio playback could not be initialized on this device.');
    });
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function restoreLibrary() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw) as Partial<StoredMusic>;
        const savedTracks = Array.isArray(saved.tracks) ? saved.tracks : [];
        const availableTracks =
          Platform.OS === 'web'
            ? savedTracks
            : savedTracks.filter(
                (track) => typeof track?.uri === 'string' && new File(track.uri).exists,
              );
        if (!isMounted) return;
        setTracks(availableTracks);
        setFavorites(Array.isArray(saved.favorites) ? saved.favorites : []);
        const availableIds = new Set(availableTracks.map((track) => track.id));
        setQueueIds(
          (Array.isArray(saved.queueIds) ? saved.queueIds : []).filter((id) =>
            availableIds.has(id),
          ),
        );
        setCurrentTrackId(
          saved.currentTrackId && availableIds.has(saved.currentTrackId)
            ? saved.currentTrackId
            : null,
        );
        if (availableTracks.length < savedTracks.length) {
          setNotice('Some imported files are no longer available on this device.');
        }
      } catch {
        if (isMounted) setError('Your saved library could not be opened.');
      } finally {
        if (isMounted) {
          hasLoadedRef.current = true;
          setIsLoading(false);
        }
      }
    }
    void restoreLibrary();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hasLoadedRef.current) return;
    const stored: StoredMusic = { tracks, favorites, queueIds, currentTrackId };
    void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stored)).catch(() => {
      setError('Your changes could not be saved. Check available device storage.');
    });
  }, [tracks, favorites, queueIds, currentTrackId]);

  const currentTrack = tracks.find((track) => track.id === currentTrackId) ?? null;

  const playTrack = useCallback(
    (track: Track, selectedQueue?: Track[]) => {
      const nextQueue = selectedQueue?.length
        ? selectedQueue
        : queueIds.some((id) => id === track.id)
          ? tracks.filter((item) => queueIds.includes(item.id))
          : [track, ...tracks.filter((item) => item.id !== track.id)];
      const deduplicatedQueue = Array.from(
        new Map(nextQueue.map((item) => [item.id, item])).values(),
      );
      setQueueIds(deduplicatedQueue.map((item) => item.id));
      setCurrentTrackId(track.id);
      setError(null);
      setNotice(null);
      finishedTrackRef.current = null;
      player.replace({ uri: track.uri, name: track.title });
      player.setActiveForLockScreen(
        true,
        { title: track.title, artist: track.artist, albumTitle: 'Pocket Player' },
        { showPreviousTrack: true, showNextTrack: true, showSeekBackward: true, showSeekForward: true },
      );
      player.play();
    },
    [player, queueIds, tracks],
  );

  const playQueueIndex = useCallback(
    (direction: 1 | -1) => {
      const activeQueue = queueIds
        .map((id) => tracks.find((track) => track.id === id))
        .filter((track): track is Track => track !== undefined);
      if (!activeQueue.length) return;
      const currentIndex = activeQueue.findIndex((track) => track.id === currentTrackId);
      const nextIndex =
        currentIndex < 0
          ? direction === 1
            ? 0
            : activeQueue.length - 1
          : (currentIndex + direction + activeQueue.length) % activeQueue.length;
      const nextTrack = activeQueue[nextIndex];
      if (nextTrack) playTrack(nextTrack, activeQueue);
    },
    [currentTrackId, playTrack, queueIds, tracks],
  );

  const skipNext = useCallback(() => playQueueIndex(1), [playQueueIndex]);
  const skipPrevious = useCallback(() => {
    if (status.currentTime > 3) {
      void player.seekTo(0);
      return;
    }
    playQueueIndex(-1);
  }, [playQueueIndex, player, status.currentTime]);

  useEffect(() => {
    if (
      status.didJustFinish &&
      currentTrackId &&
      finishedTrackRef.current !== currentTrackId
    ) {
      finishedTrackRef.current = currentTrackId;
      skipNext();
    }
  }, [currentTrackId, skipNext, status.didJustFinish]);

  const importTracks = useCallback(async () => {
    setError(null);
    setNotice(null);
    setIsImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        multiple: true,
        copyToCacheDirectory: true,
        base64: false,
      });
      if (result.canceled) return;
      const alreadyAdded = new Set(tracks.map((track) => track.fileName.toLowerCase()));
      const audioDirectory =
        Platform.OS === 'web' ? null : new Directory(Paths.document, 'PocketPlayer');
      audioDirectory?.create({ idempotent: true, intermediates: true });
      const additions: Track[] = [];
      for (const asset of result.assets) {
        const fileName = asset.name.trim() || 'Audio file';
        if (alreadyAdded.has(fileName.toLowerCase())) continue;
        const id = makeId();
        let uri = asset.uri;
        if (audioDirectory) {
          const extension = fileName.match(/\.[a-zA-Z0-9]{1,8}$/)?.[0] ?? '.audio';
          const destination = new File(audioDirectory, `${id}${extension}`);
          await new File(asset.uri).copy(destination);
          uri = destination.uri;
        }
        const details = trackDetails(fileName);
        additions.push({ id, title: details.title, artist: details.artist, fileName, uri });
        alreadyAdded.add(fileName.toLowerCase());
      }
      if (additions.length) {
        setTracks((current) => [...current, ...additions]);
        setNotice(
          additions.length === 1
            ? '1 track added to your library.'
            : `${additions.length} tracks added to your library.`,
        );
      } else {
        setNotice('Those tracks are already in your library.');
      }
    } catch {
      setError('Could not import those files. Try choosing audio files from device storage.');
    } finally {
      setIsImporting(false);
    }
  }, [tracks]);

  const togglePlayback = useCallback(() => {
    if (!currentTrack) return;
    if (status.playing) {
      player.pause();
    } else {
      if (!status.isLoaded) {
        player.replace({ uri: currentTrack.uri, name: currentTrack.title });
      }
      player.play();
    }
  }, [currentTrack, player, status.isLoaded, status.playing]);

  const toggleFavorite = useCallback((trackId: string) => {
    setFavorites((current) =>
      current.includes(trackId)
        ? current.filter((id) => id !== trackId)
        : [...current, trackId],
    );
  }, []);

  const addToQueue = useCallback(
    (track: Track) => {
      setQueueIds((current) =>
        current.includes(track.id) ? current : [...current, track.id],
      );
      setNotice(`Added “${track.title}” to your queue.`);
    },
    [],
  );

  const clearQueue = useCallback(() => {
    setQueueIds([]);
    setNotice('Up next has been cleared.');
  }, []);

  const clearMessages = useCallback(() => {
    setNotice(null);
    setError(null);
  }, []);

  const value = useMemo<MusicContextValue>(
    () => ({
      tracks,
      favorites,
      queueIds,
      currentTrack,
      isPlaying: status.playing,
      currentTime: status.currentTime,
      duration: status.duration,
      isLoaded: status.isLoaded,
      isLoading,
      isImporting,
      error: error ?? status.error,
      notice,
      view,
      setView,
      importTracks,
      playTrack,
      togglePlayback,
      skipNext,
      skipPrevious,
      seekTo: (seconds) => void player.seekTo(seconds),
      toggleFavorite,
      addToQueue,
      clearQueue,
      clearMessages,
    }),
    [
      tracks,
      favorites,
      queueIds,
      currentTrack,
      status.playing,
      status.currentTime,
      status.duration,
      status.isLoaded,
      status.error,
      isLoading,
      isImporting,
      error,
      notice,
      view,
      importTracks,
      playTrack,
      togglePlayback,
      skipNext,
      skipPrevious,
      player,
      toggleFavorite,
      addToQueue,
      clearQueue,
      clearMessages,
    ],
  );

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic() {
  const context = useContext(MusicContext);
  if (!context) throw new Error('useMusic must be used inside MusicProvider');
  return context;
}
