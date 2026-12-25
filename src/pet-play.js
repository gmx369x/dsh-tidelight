// TideLight pet play, written 2026-12-26. GPL-3.0-only. See NOTICE.
// Every few seconds the pets jump somewhere. The rig's own physics moves them, so landings, bumps and dragging still work.
// This text is added to the pet rig when the plugin is built (scripts/build.mjs), because it needs the rig's private helpers.
const petLeapMethod=`      stayAwake() {
        if (!disposed && !reducedMotion) markActivity();
      },
      jumpAbout() {
        const now = nowMs();
        if (disposed || reducedMotion || dozing || parked || streaming || hasError || yieldMode !== 'none' || now < duetUntil ||
          allActiveEnts().some((e) => e.dragging) ||
          isHostDetached() || isDocHidden() || isHostSleeping() || isWindowBlurred() || isPpOpen()) return 0;
        const free = (e) => !e.dragging && !e.ballisticActive && !e.stackedOn && !e.leap && !e.act && !e.seq && !(e.y || 0) &&
          !findDirectRider(e.id) && !(isMiniEnt(e) ? e.canvas : e.el)?.hasAttribute('data-prism-in-flight');
        const calm = (e) => isMiniEnt(e) || !e.overridePose || e.overridePose === 'walk' || nowMs() >= e.overrideUntil;
        const ready = allActiveEnts().filter((e) => free(e) && calm(e));
        if (!ready.length) return 0;
        // Usually one pet jumps. Now and then they all go, one after another.
        // The two that waited longest are next, so nobody is left out.
        const waited = [...ready].sort((a, b) => (a.jumpedAt || 0) - (b.jumpedAt || 0));
        const jumpers = random() < 0.22 ? ready : [waited[floor(random() * min(2, waited.length))]];
        // During play, a bumped pet must not land on another one's head and stay there.
        playUntil = now + 2400 + jumpers.length * 140;
        const launch = (ent) => {
          const mini = isMiniEnt(ent);
          ent.jumpedAt = nowMs();
          const { minX, maxX } = stageBoundsX();
          const cx = getEntWorldCx(ent);
          const left = max(0, cx - entHalfW(ent) - minX);
          const right = max(0, maxX - entHalfW(ent) - cx);
          const dir = random() * (left + right) < right ? 1 : -1;
          const high = random() < 0.35;
          const up = (mini ? 5.2 : 6.3) + random() * 1.4 + (high ? 1.4 : 0);
          const reach = high ? 0.5 + random() : 2.4 + random() * 3.2;
          // About 4.2 frames in the air per unit of speed. Stop short of the edge.
          const vx = dir * min(reach, (dir > 0 ? right : left) / (up * 4.2));
          startEntityBallistic(ent, vx, -up, { noSnap: true });
          if (!mini) {
            ent.overridePose = 'spinHop';
            ent.faceDir = dir > 0 ? 'right' : 'left';
            renderAllFrames();
          }
        };
        jumpers.forEach((ent, i) => later(1 + i * 140, () => {
          if (disposed || reducedMotion || streaming || !free(ent)) return;
          if (isMiniEnt(ent)) { launch(ent); return; }
          playSeq(ent, [['squash', 2, 2, -1, 0]]);
          later(TICK * 2, () => {
            if (!disposed && !reducedMotion && !ent.dragging && !ent.ballisticActive && !ent.stackedOn && !findDirectRider(ent.id)) launch(ent);
          });
        }));
        return jumpers.length;
      },
`;
