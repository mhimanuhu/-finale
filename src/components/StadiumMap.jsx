import { useState, useEffect, useRef } from 'react';
import { Stage, Layer, Rect, Text, Circle, Group, Ellipse, Line } from 'react-konva';
import Konva from 'konva';

const VolunteerDot = ({ x, y, active }) => {
  const circleRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const circle = circleRef.current;
    if (!circle) return;

    if (animRef.current) animRef.current.stop();

    const speed = active ? 4 : 2;
    const layer = circle.getLayer();
    
    if (layer) {
      animRef.current = new Konva.Animation((frame) => {
        const scale = 1 + Math.sin(frame.time * speed / 1000) * 0.3;
        circle.scale({ x: scale, y: scale });
      }, layer);
      animRef.current.start();
    }

    return () => {
      if (animRef.current) animRef.current.stop();
    };
  }, [active]);

  return (
    <Circle
      ref={circleRef}
      x={x}
      y={y}
      radius={8}
      fill={active ? '#ff2d55' : '#ffffff'}
      shadowColor={active ? '#ff2d55' : '#ffffff'}
      shadowBlur={active ? 15 : 5}
    />
  );
};

const FlashRect = ({ color, ...props }) => {
  const rectRef = useRef(null);
  const prevColor = useRef(color);

  useEffect(() => {
    if (color === '#ff2d55' && prevColor.current !== '#ff2d55') {
      const rect = rectRef.current;
      if (rect) {
        const tween = new Konva.Tween({
          node: rect,
          duration: 0.2,
          opacity: 0.8,
          yoyo: true,
          onFinish: () => rect.opacity(0.3)
        });
        tween.play();
      }
    }
    prevColor.current = color;
  }, [color]);

  return <Rect ref={rectRef} opacity={0.3} fill={color} stroke={color} strokeWidth={2} cornerRadius={4} {...props} />;
};

const StadiumMap = ({ zones = {}, volunteers = {}, onZoneClick }) => {
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [stagePos, setStagePos] = useState({ x: 0, y: 0 });
  const [stageScale, setStageScale] = useState(1);
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, text: '' });
  
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const w = containerRef.current.offsetWidth;
        const h = containerRef.current.offsetHeight;
        setDimensions({ width: w, height: h });
        
        // Auto scale to fit 800x600 logical map size
        const scaleX = w / 800;
        const scaleY = h / 600;
        const scale = Math.min(scaleX, scaleY) * 0.95; 
        setStageScale(scale);
        setStagePos({
          x: (w - 800 * scale) / 2,
          y: (h - 600 * scale) / 2,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const handleWheel = (e) => {
    e.evt.preventDefault();
    const scaleBy = 1.05;
    const stage = e.target.getStage();
    const oldScale = stage.scaleX();

    const mousePointTo = {
      x: stage.getPointerPosition().x / oldScale - stage.x() / oldScale,
      y: stage.getPointerPosition().y / oldScale - stage.y() / oldScale,
    };

    const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    setStageScale(newScale);
    setStagePos({
      x: -(mousePointTo.x - stage.getPointerPosition().x / newScale) * newScale,
      y: -(mousePointTo.y - stage.getPointerPosition().y / newScale) * newScale,
    });
  };

  const getColor = (density) => {
    if (density > 80) return '#ff2d55';
    if (density > 60) return '#ff9500';
    return '#30d158';
  };

  const isRecent = (lastUpdated) => {
    if (!lastUpdated) return false;
    const diff = Date.now() - new Date(lastUpdated).getTime();
    return diff < 60000;
  };

  const handleMouseEnter = (e, text) => {
    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();
    setTooltip({ visible: true, x: pos.x, y: pos.y, text });
    if (containerRef.current) containerRef.current.style.cursor = 'pointer';
  };

  const handleMouseMove = (e) => {
    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();
    setTooltip(prev => ({ ...prev, x: pos.x, y: pos.y }));
  };

  const handleMouseLeave = () => {
    setTooltip(prev => ({ ...prev, visible: false }));
    if (containerRef.current) containerRef.current.style.cursor = 'grab';
  };

  const gates = [
    { id: 'gate1', x: 380, y: 20, w: 40, h: 20, label: 'G1' },
    { id: 'gate3', x: 720, y: 280, w: 20, h: 40, label: 'G3' },
    { id: 'gate5', x: 380, y: 560, w: 40, h: 20, label: 'G5' },
    { id: 'gate7', x: 60, y: 280, w: 20, h: 40, label: 'G7' },
    { id: 'gate9', x: 120, y: 80, w: 40, h: 20, label: 'G9' },
  ];

  const stands = [
    { id: 'standNorth', x: 250, y: 80, w: 300, h: 80, label: 'NORTH STAND' },
    { id: 'standSouth', x: 250, y: 440, w: 300, h: 80, label: 'SOUTH STAND' },
    { id: 'standEast', x: 620, y: 180, w: 80, h: 240, label: 'EAST STAND' },
    { id: 'standWest', x: 100, y: 180, w: 80, h: 240, label: 'WEST STAND' },
  ];

  // Generate tactical grid lines for background
  const gridLines = [];
  for (let x = 0; x <= 800; x += 40) {
    gridLines.push(<Line key={`grid-x-${x}`} points={[x, 0, x, 600]} stroke="rgba(255,255,255,0.03)" strokeWidth={1} />);
  }
  for (let y = 0; y <= 600; y += 40) {
    gridLines.push(<Line key={`grid-y-${y}`} points={[0, y, 800, y]} stroke="rgba(255,255,255,0.03)" strokeWidth={1} />);
  }

  return (
    <div ref={containerRef} className="w-full h-full bg-ops-black relative cursor-grab active:cursor-grabbing overflow-hidden">
      {/* HTML Tooltip */}
      {tooltip.visible && (
        <div 
          className="absolute pointer-events-none bg-black/90 text-white text-xs px-3 py-1.5 rounded border border-white/20 z-50 whitespace-nowrap shadow-lg font-mono"
          style={{ left: tooltip.x + 15, top: tooltip.y + 15 }}
        >
          {tooltip.text}
        </div>
      )}

      {/* Map Legend Overlay */}
      <div className="absolute bottom-4 left-4 z-40 bg-[#0a0a0f]/85 backdrop-blur-md px-3.5 py-2 rounded-lg border border-white/10 flex gap-4 text-[11px] font-mono select-none">
        <div className="flex items-center gap-1.5"><span className="text-[#ff2d55]">🔴</span> Critical</div>
        <div className="flex items-center gap-1.5"><span className="text-[#ff9500]">🟡</span> Warning</div>
        <div className="flex items-center gap-1.5"><span className="text-[#30d158]">🟢</span> Safe</div>
      </div>

      <Stage
        width={dimensions.width}
        height={dimensions.height}
        draggable
        onWheel={handleWheel}
        x={stagePos.x}
        y={stagePos.y}
        scaleX={stageScale}
        scaleY={stageScale}
      >
        <Layer>
          {/* Background Grid Overlay */}
          {gridLines}

          {/* Pitch */}
          <Ellipse x={400} y={300} radiusX={150} radiusY={120} fill="#1a3a1a" />
          {/* Field Boundary circle line (white, 10% opacity) */}
          <Ellipse x={400} y={300} radiusX={130} radiusY={100} stroke="#ffffff" strokeWidth={2} opacity={0.1} />
          <Circle x={400} y={300} radius={30} fill="#8B7355" />

          {/* Stands */}
          {stands.map(stand => {
            const zData = zones[stand.id] || { density: 0 };
            const color = getColor(zData.density);
            return (
              <Group 
                key={stand.id} 
                x={stand.x} y={stand.y}
                onMouseEnter={(e) => handleMouseEnter(e, stand.label)}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                onClick={() => onZoneClick && onZoneClick(stand.id)}
                onTap={() => onZoneClick && onZoneClick(stand.id)}
              >
                <FlashRect
                  width={stand.w}
                  height={stand.h}
                  color={color}
                />
                <Text
                  x={0} y={stand.h / 2 - 8}
                  width={stand.w}
                  text={`${zData.density}%`}
                  align="center"
                  fill="#fff"
                  fontSize={16}
                  fontFamily='"Space Grotesk", sans-serif'
                  fontStyle="bold"
                />
              </Group>
            );
          })}

          {/* Gates */}
          {gates.map(gate => {
            const zData = zones[gate.id] || { density: 0 };
            const color = getColor(zData.density);
            const volId = zData.volunteerID;
            const volData = volunteers[volId] || {};
            const activeInstruction = isRecent(volData.lastUpdated);
            
            const signageText = zData.signage ? zData.signage.substring(0, 20) : '';
            // For the glow effect, we approximate recent update if instruction is active and signage exists
            const signageActive = isRecent(volData.lastUpdated) && signageText; 

            return (
              <Group 
                key={gate.id} 
                x={gate.x} y={gate.y}
                onMouseEnter={(e) => handleMouseEnter(e, gate.id.toUpperCase())}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                onClick={() => onZoneClick && onZoneClick(gate.id)}
                onTap={() => onZoneClick && onZoneClick(gate.id)}
              >
                {/* Gate Rectangle */}
                <Rect
                  width={gate.w}
                  height={gate.h}
                  fill={color}
                  cornerRadius={2}
                />
                <Text
                  x={0} y={gate.h + 5}
                  width={gate.w > 20 ? gate.w : 40}
                  text={gate.label}
                  fill="#fff"
                  fontSize={14}
                  align={gate.w > 20 ? "center" : "left"}
                  fontFamily='"Space Grotesk", sans-serif'
                />

                {/* Signage Board */}
                {signageText && (
                  <Group x={gate.w + 10} y={0}>
                    <Rect
                      width={100} height={16}
                      fill="#0a0a0f"
                      stroke="#00d4ff"
                      strokeWidth={1}
                      shadowColor={signageActive ? '#00d4ff' : 'transparent'}
                      shadowBlur={signageActive ? 8 : 0}
                    />
                    <Text
                      x={2} y={3}
                      width={96}
                      text={signageText}
                      fill="#00d4ff"
                      fontSize={10}
                      align="center"
                      fontFamily="monospace"
                      wrap="none"
                    />
                  </Group>
                )}

                {/* Volunteer Dot */}
                {volId && (
                  <Group x={-15} y={gate.h / 2}>
                    <VolunteerDot x={0} y={0} active={activeInstruction} />
                  </Group>
                )}
              </Group>
            );
          })}
        </Layer>
      </Stage>
    </div>
  );
};

export default StadiumMap;
