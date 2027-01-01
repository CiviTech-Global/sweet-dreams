import type { ReactNode } from 'react';
import type { Dept, Photo } from '@/lib/types';
import { Pic } from './pic';
/** The opening of each room. Same parts, three shapes: an arch, a cabinet, a scoop. */
export const RoomHero = ({
  room,
  title,
  line,
  children,
  photo,
}: {
  room: Dept;
  title: ReactNode;
  line: string;
  children: ReactNode;
  photo: Photo;
}) => (
  <section className={`room-hero ${room}`} data-room={room}>
    <div className="wrap">
      <div className="room-hero-text">
        <p className="script">{line}</p>
        <h1>{title}</h1>
        <div className="lead">{children}</div>
      </div>
      <div className="frame">
        <Pic photo={photo} sizes="(max-width: 900px) 92vw, 50vw" first />
      </div>
    </div>
  </section>
);
