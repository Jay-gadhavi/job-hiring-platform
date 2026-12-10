import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const RING_FRACTIONS = [0.25, 0.5, 0.75, 1];

/**
 * Interactive 3D Local Coverage Map powered by Three.js.
 * - Plots real workers using GPS bearing/distance when available.
 * - Projects 3D coordinates to 2D clickable HTML labels (works on mobile & desktop).
 * - Displays distance ring labels and a quick Call / Book action card on selection.
 */
export default function LocalRadarCanvas({
  workers = [],
  radius = 25,
  useGps = false,
  gpsCoords = null,
  selectedWorkerId = null,
  onSelectWorker,
  onBookWorker,
  canBook = false,
  requestingId = null,
}) {
  const containerRef = useRef(null);
  const labelRefs = useRef({});
  const ringLabelRefs = useRef({});
  const [hoveredId, setHoveredId] = useState(null);

  const onSelectRef = useRef(onSelectWorker);
  onSelectRef.current = onSelectWorker;

  const isPausedRef = useRef(false);
  isPausedRef.current = Boolean(hoveredId || selectedWorkerId);

  const visibleWorkers = workers.slice(0, 14);
  const selectedWorker = workers.find((w) => w._id === selectedWorkerId) || null;
  const ringRadiiKm = RING_FRACTIONS.map((f) => Number((radius * f).toFixed(1)));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 300;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 5.2, 6.4);
    camera.lookAt(0, -0.15, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const disposables = [];
    const track = (obj) => {
      disposables.push(obj);
      return obj;
    };

    // 1. Subtle ground disc
    const baseGeo = track(new THREE.CircleGeometry(2.75, 64));
    const baseMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x1e3a5f,
        transparent: true,
        opacity: 0.04,
        side: THREE.DoubleSide,
      })
    );
    const baseDisc = new THREE.Mesh(baseGeo, baseMat);
    baseDisc.rotation.x = -Math.PI / 2;
    baseDisc.position.y = -0.02;
    rootGroup.add(baseDisc);

    // 2. Concentric distance rings scaled to selected max radius
    const ringAnchors = [];
    ringRadiiKm.forEach((rVal, idx) => {
      const rWorld = 0.65 + idx * 0.58;
      const isSelectedRing = useGps && idx === ringRadiiKm.length - 1;
      const ringGeo = track(
        new THREE.RingGeometry(rWorld - 0.014, rWorld + (isSelectedRing ? 0.032 : 0.014), 64)
      );
      const ringMat = track(
        new THREE.MeshBasicMaterial({
          color: isSelectedRing ? 0x1e3a5f : 0x94a3b8,
          transparent: true,
          opacity: isSelectedRing ? 0.85 : 0.3,
          side: THREE.DoubleSide,
        })
      );
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      rootGroup.add(ring);

      const anchor = new THREE.Object3D();
      anchor.position.set(0, 0.02, rWorld);
      rootGroup.add(anchor);
      ringAnchors.push({ km: rVal, anchor });
    });

    // 3. Crosshair axes
    const axisMat = track(
      new THREE.LineBasicMaterial({ color: 0xa8a29e, transparent: true, opacity: 0.25 })
    );
    const axisGeo1 = track(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-2.65, 0, 0),
        new THREE.Vector3(2.65, 0, 0),
      ])
    );
    const axisGeo2 = track(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, -2.65),
        new THREE.Vector3(0, 0, 2.65),
      ])
    );
    rootGroup.add(new THREE.Line(axisGeo1, axisMat));
    rootGroup.add(new THREE.Line(axisGeo2, axisMat));

    // 4. Center "You" pin (Cobalt Blue)
    const youGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 24));
    const youMat = track(new THREE.MeshBasicMaterial({ color: 0x1e3a5f }));
    const youPin = new THREE.Mesh(youGeo, youMat);
    youPin.position.y = 0.14;
    rootGroup.add(youPin);

    // 5. Real worker markers with optional GPS bearing
    const workerMeshes = [];
    const maxWorkers = visibleWorkers.length;

    for (let i = 0; i < maxWorkers; i++) {
      const w = visibleWorkers[i];
      let angle = (i / Math.max(maxWorkers, 1)) * Math.PI * 2 + 0.4;

      const coords = w.location?.coordinates;
      if (
        useGps &&
        gpsCoords?.lat &&
        gpsCoords?.lng &&
        Array.isArray(coords) &&
        coords.length === 2 &&
        (coords[0] !== 0 || coords[1] !== 0)
      ) {
        const dLng = coords[0] - gpsCoords.lng;
        const dLat = coords[1] - gpsCoords.lat;
        if (dLng !== 0 || dLat !== 0) {
          angle = Math.atan2(dLng, dLat);
        }
      }

      let distWorld = 1.2 + (i % 3) * 0.48;
      if (typeof w.distanceKm === 'number' && radius > 0) {
        const ratio = Math.min(w.distanceKm / radius, 1);
        distWorld = 0.25 + ratio * 2.14;
      }

      const x = Math.cos(angle) * distWorld;
      const z = Math.sin(angle) * distWorld;

      const isSelected = selectedWorkerId === w._id;
      const pinColor = w.available ? 0x15803d : 0x78716c;

      const pinGeo = track(new THREE.SphereGeometry(isSelected ? 0.145 : 0.11, 20, 20));
      const pinMat = track(new THREE.MeshBasicMaterial({ color: pinColor }));
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.set(x, 0.24, z);
      pin.userData = { worker: w, baseY: 0.24, phase: i * 0.8 };

      // Selected halo ring on ground plane
      if (isSelected) {
        const haloGeo = track(new THREE.RingGeometry(0.18, 0.25, 32));
        const haloMat = track(
          new THREE.MeshBasicMaterial({
            color: 0x1e3a5f,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.9,
          })
        );
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.set(x, 0.01, z);
        rootGroup.add(halo);
      }

      const stemGeo = track(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x, 0, z),
          new THREE.Vector3(x, 0.24, z),
        ])
      );
      const stemMat = track(
        new THREE.LineBasicMaterial({ color: pinColor, transparent: true, opacity: 0.65 })
      );
      rootGroup.add(new THREE.Line(stemGeo, stemMat));
      rootGroup.add(pin);
      workerMeshes.push(pin);
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    const tiltTarget = { x: 0, y: 0 };
    const tiltCurrent = { x: 0, y: 0 };
    const tempVec = new THREE.Vector3();

    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointer.set(nx, ny);
      tiltTarget.x = nx * 0.15;
      tiltTarget.y = ny * 0.1;
    };

    const handlePointerLeave = () => {
      pointer.set(-99, -99);
      tiltTarget.x = 0;
      tiltTarget.y = 0;
      setHoveredId(null);
    };

    const handleClick = (e) => {
      // Ignore clicks originating on HTML overlay controls
      if (e.target !== renderer.domElement) return;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(workerMeshes, false);
      if (hits.length > 0 && hits[0].object.userData.worker) {
        onSelectRef.current?.(hits[0].object.userData.worker);
      }
    };

    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);
    container.addEventListener('click', handleClick);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let animId;
    let accumulatedSpin = 0;
    let lastTime = performance.now();

    const animate = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isPausedRef.current) {
        accumulatedSpin += dt * 0.06;
      }

      tiltCurrent.x += (tiltTarget.x - tiltCurrent.x) * 0.06;
      tiltCurrent.y += (tiltTarget.y - tiltCurrent.y) * 0.06;

      rootGroup.rotation.y = tiltCurrent.x + accumulatedSpin;
      rootGroup.rotation.x = -tiltCurrent.y * 0.35;

      const t = now * 0.001;
      const cw = container.clientWidth || width;
      const ch = container.clientHeight || height;

      for (const pin of workerMeshes) {
        pin.position.y = pin.userData.baseY + Math.sin(t * 2.2 + pin.userData.phase) * 0.035;

        // Project 3D pin to 2D label position
        const wId = pin.userData.worker._id;
        const labelEl = labelRefs.current[wId];
        if (labelEl) {
          pin.getWorldPosition(tempVec);
          tempVec.y += 0.22;
          tempVec.project(camera);
          const sx = (tempVec.x * 0.5 + 0.5) * cw;
          const sy = (-tempVec.y * 0.5 + 0.5) * ch;
          labelEl.style.transform = `translate(-50%, -100%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
          labelEl.style.opacity = tempVec.z < 1 ? '1' : '0';
        }
      }

      // Project ring distance labels
      for (const rItem of ringAnchors) {
        const rEl = ringLabelRefs.current[rItem.km];
        if (rEl) {
          rItem.anchor.getWorldPosition(tempVec);
          tempVec.project(camera);
          const sx = (tempVec.x * 0.5 + 0.5) * cw;
          const sy = (-tempVec.y * 0.5 + 0.5) * ch;
          rEl.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
        }
      }

      // Hover detection
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(workerMeshes, false);
      if (hits.length > 0) {
        const w = hits[0].object.userData.worker;
        container.style.cursor = 'pointer';
        setHoveredId((prev) => (prev === w._id ? prev : w._id));
      } else {
        container.style.cursor = 'default';
        setHoveredId((prev) => (prev ? null : prev));
      }

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('click', handleClick);
      disposables.forEach((d) => d.dispose?.());
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workers, radius, useGps, gpsCoords, selectedWorkerId]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '295px',
        position: 'relative',
        borderRadius: '14px',
        border: '1px solid var(--border-structural)',
        background: 'var(--bg-secondary)',
        boxShadow: '0 6px 20px var(--glass-shadow)',
        overflow: 'hidden',
      }}
      aria-label="Interactive 3D map of nearby skilled workers"
    >
      {/* Top Left Legend */}
      <div
        style={{
          position: 'absolute',
          top: '12px',
          left: '14px',
          pointerEvents: 'none',
          zIndex: 3,
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        }}
      >
        <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
          Nearby Workers Map ({workers.length})
        </span>
        <div style={{ display: 'flex', gap: '10px', fontSize: '12px', color: 'var(--text-secondary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)' }} /> You
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#15803d' }} /> Available
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#78716c' }} /> Busy
          </span>
        </div>
      </div>

      {/* Projected Ring Distance Labels (only shown when a location radius is active) */}
      {useGps && ringRadiiKm.map((km, idx) => (
        <span
          key={km}
          ref={(el) => {
            if (el) ringLabelRefs.current[km] = el;
          }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            pointerEvents: 'none',
            fontSize: '10px',
            fontWeight: 600,
            color: idx === ringRadiiKm.length - 1 ? 'var(--accent)' : 'var(--text-muted)',
            background: 'var(--bg-secondary)',
            padding: '1px 4px',
            borderRadius: '4px',
            opacity: 0.85,
            zIndex: 1,
          }}
        >
          {km}km
        </span>
      ))}

      {/* Always-Visible Projected Worker Name/Price Pills */}
      {visibleWorkers.map((w) => {
        const isSelected = selectedWorkerId === w._id;
        const isHovered = hoveredId === w._id;
        return (
          <button
            key={w._id}
            type="button"
            ref={(el) => {
              if (el) labelRefs.current[w._id] = el;
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectWorker?.(w);
            }}
            onMouseEnter={() => setHoveredId(w._id)}
            onMouseLeave={() => setHoveredId(null)}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              zIndex: isSelected || isHovered ? 5 : 2,
              padding: '4px 8px',
              borderRadius: '8px',
              fontSize: '11.5px',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              background: isSelected ? 'var(--accent)' : 'var(--bg-primary)',
              color: isSelected ? '#ffffff' : 'var(--text-primary)',
              border: `1px solid ${isSelected || isHovered ? 'var(--accent)' : 'var(--border-strong)'}`,
              boxShadow: '0 4px 12px var(--glass-shadow)',
              transition: 'background 0.15s ease, color 0.15s ease, border-color 0.15s ease',
            }}
          >
            {(w.user?.name?.trim()?.split(' ')[0] || 'Worker')} · ₹{w.hourlyRate || 350}
            {typeof w.distanceKm === 'number' ? ` · ${w.distanceKm} km` : ''}
          </button>
        );
      })}

      {/* Quick Action Card when a worker is selected */}
      {selectedWorker ? (
        <div
          style={{
            position: 'absolute',
            bottom: '10px',
            left: '10px',
            right: '10px',
            zIndex: 6,
            padding: '10px 12px',
            borderRadius: '10px',
            background: 'var(--bg-primary)',
            border: '1px solid var(--accent)',
            boxShadow: '0 8px 24px var(--glass-shadow)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>
              {selectedWorker.user?.name} · ₹{selectedWorker.hourlyRate || 350}/hr
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              {selectedWorker.skills?.[0]} · {selectedWorker.city}
              {selectedWorker.distanceKm !== undefined ? ` · ${selectedWorker.distanceKm} km away` : ''}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            {canBook && selectedWorker.phone && (
              <a
                href={`tel:${selectedWorker.phone}`}
                className="btn-secondary"
                style={{ padding: '6px 10px', minHeight: '34px', fontSize: '12.5px', textDecoration: 'none' }}
              >
                Call
              </a>
            )}
            {canBook && (
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '6px 12px', minHeight: '34px', fontSize: '12.5px' }}
                onClick={() => onBookWorker?.(selectedWorker)}
                disabled={requestingId === selectedWorker._id}
              >
                {requestingId === selectedWorker._id ? 'Booking...' : 'Book'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectWorker?.(null)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '16px',
                cursor: 'pointer',
                padding: '4px 6px',
              }}
              aria-label="Close selection"
            >
              ×
            </button>
          </div>
        </div>
      ) : (
        <div
          style={{
            position: 'absolute',
            bottom: '10px',
            right: '14px',
            fontSize: '12px',
            color: 'var(--text-muted)',
            pointerEvents: 'none',
            zIndex: 3,
          }}
        >
          Tap any worker name on the map to Call or Book
        </div>
      )}
    </div>
  );
}
