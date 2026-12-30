import type { Talk } from '@/entities/talk';
import type { PlaybackPageProps } from '@/shared/ui';
import React, { useState, useEffect, useCallback } from 'react';
import { IconHeartOff } from '@tabler/icons-react';
import { Player } from '@/widgets/player';
import { ListView } from '@/shared/ui';
import { useLanguage, useTranslation } from '@/shared/i18n';
import { formatDuration, formatTalkDate, useFocusedTalk } from '@/entities/talk';
import { readWatchlist } from '@/features/watchlist';

const WatchlistView = React.memo(function WatchlistView({ onClose, onFocusSidebar, sidebarFocused, setIsPlayerFullscreen }: PlaybackPageProps) {
  const t = useTranslation();
  const language = useLanguage();
  const [watchlist, setWatchlist] = useState<Talk[]>(readWatchlist);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState<Talk | null>(null);
  const playerIsOpen = selectedEvent !== null;
  useFocusedTalk(watchlist[selectedIndex], !sidebarFocused && !playerIsOpen);

  useEffect(() => {
    const loadWatchlist = () => setWatchlist(readWatchlist());

    window.addEventListener('storage', loadWatchlist);
    window.addEventListener('watchlistUpdate', loadWatchlist);

    return () => {
      window.removeEventListener('storage', loadWatchlist);
      window.removeEventListener('watchlistUpdate', loadWatchlist);
    };
  }, []);

  const handleSelect = useCallback((item: Talk) => {
    setSelectedEvent(item);
    setIsPlayerFullscreen(true);
  }, [setIsPlayerFullscreen]);

  const renderItem = useCallback((event: Talk, _index: number, near: boolean) => (
    <>
      {event.images?.thumbUrl && (
        <div className="rowPicture">
          <img
            src={near ? event.images.thumbUrl : undefined}
            alt={near ? event.title : ''}
            className="watchlistView__thumbnail"
          />
          {event.duration > 0 && <span className="durationBadge">{formatDuration(event.duration)}</span>}
        </div>
      )}
      <div className="watchlistView__info">
        <div className="watchlistView__title">{event.title}</div>
        <div className="watchlistView__meta">
          {[event.conference_title, !event.images?.thumbUrl && event.duration > 0 && formatDuration(event.duration), formatTalkDate(language, event)].filter(Boolean).join(' • ')}
        </div>
      </div>
    </>
  ), [language]);

  return (
    <>
      {selectedEvent && (
        <div className="player-fullscreen-container">
          <Player
            event={selectedEvent}
            conferenceTitle={selectedEvent.conference_title || ''}
            onClose={() => {
              setSelectedEvent(null);
              setIsPlayerFullscreen(false);
            }}
          />
        </div>
      )}
      <div className={playerIsOpen ? 'pageUnderPlayer' : undefined}>
        <ListView
          title={t('Watchlist')}
          items={watchlist}
          loading={false}
          selectedIndex={selectedIndex}
          setSelectedIndex={setSelectedIndex}
          onClose={onClose}
          onSelect={handleSelect}
          onFocusSidebar={onFocusSidebar}
          sidebarFocused={sidebarFocused}
          disabled={playerIsOpen}
          emptyIcon={<IconHeartOff size={120} stroke={1.5} color="var(--text-muted)" />}
          emptyMessage={t('Your watchlist is empty')}
          renderItem={renderItem}
          className="watchlistView"
          itemClassName="watchlistView__item"
          selectedItemClassName="watchlistView__item--selected"
          countLabel={watchlist.length > 0 ? (watchlist.length === 1 ? t('{count} video', { count: 1 }) : t('{count} videos', { count: watchlist.length })) : null}
        />
      </div>
    </>
  );
});

export default WatchlistView;
