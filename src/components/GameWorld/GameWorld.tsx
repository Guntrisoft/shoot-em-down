import React from 'react';
import { View } from 'react-native';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../game/config';
import Fighter from '../Fighter/Fighter';
import Enemy from '../Enemy/Enemy';
import Bullet from '../Bullet/Bullet';
import Explosion from '../Explosion/Explosion';
import PickupItem from '../PickupItem/PickupItem';
import { styles } from './GameWorld.styles';

type GameWorldProps = {
  currentGame: any;
  stars: any[];
  frame: number;
};
const TEXTURE_ROWS = [0, 1, 2, 3, 4, 5];
const TEXTURE_COLS = [0, 1, 2, 3, 4, 5, 6];

export default function GameWorld({ currentGame, stars, frame }: GameWorldProps) {
  const isIndoor = currentGame.environmentMode === 'indoor';
  const transition = currentGame.environmentTransition || 'none';
  const isEntering = transition === 'entering';
  const isExiting = transition === 'exiting';
  const transitionDuration = currentGame.environmentTransitionDuration || 1;
  const transitionTimer = currentGame.environmentTransitionTimer || 0;
  const transitionProgress = 1 - transitionTimer / transitionDuration;
  const indoorCoverage = isEntering ? transitionProgress : isIndoor ? 1 : 0;
  const showStars = !isIndoor && !isExiting;
  const indoorBackdrop = currentGame.indoorBackdrop || [];
  const indoorPortalWidth = Math.max(0, Math.min(SCREEN_WIDTH, SCREEN_WIDTH * indoorCoverage));
  const indoorPortalLeft = SCREEN_WIDTH - indoorPortalWidth;
  const hasIndoorPortal = isEntering && indoorPortalWidth > 1;
  const tunnelCurve = isEntering ? 140 : 0;

  const tileColors = ['#4b5563', '#3f4a3d', '#5b5f45', '#374151'];
  const renderIndoorTexture = (width: number, left: number) => (
    <View style={[styles.indoorTextureWrap, { width, left }]}>
      <View style={styles.indoorTextureBase} />
      {TEXTURE_ROWS.map((rowIdx) => (
        <View
          key={`row-${rowIdx}`}
          style={[
            styles.indoorTextureRow,
            {
              top: rowIdx * 70 + 8,
              opacity: rowIdx % 2 === 0 ? 0.42 : 0.3,
            },
          ]}
        />
      ))}
      {TEXTURE_COLS.map((colIdx) => (
        <View
          key={`col-${colIdx}`}
          style={[
            styles.indoorTexturePipe,
            {
              left: colIdx * 92 + 16,
              height: colIdx % 2 === 0 ? 62 : 46,
              top: colIdx % 2 === 0 ? 18 : 36,
            },
          ]}
        />
      ))}
    </View>
  );
  const renderIndoorTiles = (xOffset = 0) =>
    indoorBackdrop
      .filter((tile: any) => {
        const left = tile.x - xOffset;
        return left + tile.w > -40 && left < SCREEN_WIDTH + 40;
      })
      .map((tile: any) => (
      <View
        key={tile.id}
        style={[
          styles.indoorTile,
          {
            left: tile.x - xOffset,
            top: tile.y,
            width: tile.w,
            height: tile.h,
            opacity: 0.26 + tile.layer * 0.2,
            backgroundColor: tileColors[tile.tone] || tileColors[0],
          },
        ]}
      >
        <View style={styles.indoorTileShine} />
        <View style={styles.indoorTileCore} />
      </View>
    ));

  return (
    <>
      <View style={[styles.spaceBackdrop, isIndoor && styles.indoorBackdropTint]} />

      {hasIndoorPortal && (
        <>
          {renderIndoorTexture(indoorPortalWidth, indoorPortalLeft)}
          <View
            style={[
              styles.indoorPortal,
              {
                left: indoorPortalLeft,
                width: indoorPortalWidth,
                borderTopLeftRadius: tunnelCurve,
                borderBottomLeftRadius: tunnelCurve,
              },
            ]}
          >
            {renderIndoorTiles(indoorPortalLeft)}
          </View>
          {isEntering && (
            <View
              style={[
                styles.tunnelRim,
                {
                  left: indoorPortalLeft - 4,
                  top: 0,
                  height: SCREEN_HEIGHT,
                  borderTopLeftRadius: tunnelCurve,
                  borderBottomLeftRadius: tunnelCurve,
                },
              ]}
            />
          )}
        </>
      )}

      {isIndoor && !isEntering && (
        <>
          {renderIndoorTexture(SCREEN_WIDTH, 0)}
          {renderIndoorTiles()}
        </>
      )}

      {isExiting && (
        <>
          {renderIndoorTexture(SCREEN_WIDTH, 0)}
          {renderIndoorTiles()}
        </>
      )}

      {showStars &&
        stars.map((star: any) => (
          <View
            key={star.id}
            style={[
              styles.star,
              {
                left: star.x,
                top: star.y,
                width: star.size,
                height: star.size,
                opacity: star.size > 2 ? 0.8 : 0.45,
              },
            ]}
          />
        ))}

      <View style={styles.ceilingBase} />
      {(currentGame.ceilingSegments || []).map((seg: any) => (
        <View
          key={seg.id}
          style={[
            styles.metalSegment,
            styles.metalSegmentCeiling,
            { left: seg.x, width: seg.width, height: seg.depth, opacity: 0.7 + seg.tone * 0.08 },
          ]}
        >
          <View style={styles.metalTopShine} />
          {Array.from({ length: seg.ridge }).map((_, idx) => (
            <View
              key={`${seg.id}-c-${idx}`}
              style={[styles.metalRib, { left: ((idx + 1) * seg.width) / (seg.ridge + 1) }]}
            />
          ))}
        </View>
      ))}

      <View style={styles.floorBase} />
      {(currentGame.floorSegments || []).map((seg: any) => (
        <View
          key={seg.id}
          style={[
            styles.metalSegment,
            styles.metalSegmentFloor,
            { left: seg.x, width: seg.width, height: seg.depth, opacity: 0.7 + seg.tone * 0.08 },
          ]}
        >
          <View style={styles.metalTopShine} />
          {Array.from({ length: seg.ridge }).map((_, idx) => (
            <View
              key={`${seg.id}-f-${idx}`}
              style={[styles.metalRib, { left: ((idx + 1) * seg.width) / (seg.ridge + 1) }]}
            />
          ))}
        </View>
      ))}

      {!currentGame.playerDead && (
        <Fighter
          x={currentGame.playerX}
          y={currentGame.playerY}
          shieldActive={(currentGame.shieldTimer || 0) > 0}
          shieldPulse={Math.sin(frame * 0.18)}
        />
      )}

      {currentGame.enemies.map((enemy: any) => (
        <Enemy key={enemy.id} enemy={enemy} />
      ))}

      {currentGame.bullets.map((bullet: any) => (
        <Bullet key={bullet.id} bullet={bullet} />
      ))}

      {currentGame.enemyBullets.map((bullet: any) => (
        <Bullet key={bullet.id} bullet={bullet} enemy />
      ))}

      {currentGame.explosions?.map((blast: any) => (
        <Explosion key={blast.id} blast={blast} />
      ))}

      {currentGame.pickups?.map((pack: any) => (
        <PickupItem key={pack.id} pack={pack} />
      ))}
    </>
  );
}
