# run_script
The code is the body of a synchronous function. In scope: `doc` (mutate it), `h` (helpers), `console.log`. `return` something to see it. Example:
  const L = h.addLayer("Balls");
  const k0 = h.keyframe(L, 0, { elements: [h.circle(100, 200, 40, { fill: "#e33" })] });
  return k0.elements[0].id;

h helpers (all return plain document JSON; `style` = { fill?, stroke?: colour | {color,width}, strokeWidth?, opacity?, id? }):
  Shapes:   h.rect(x, y, w, h, style & {radius?})   h.circle(cx, cy, r, style)   h.ellipse(cx, cy, rx, ry, style)
            h.polygon(points, style & {holes?})   h.regular(cx, cy, r, sides, style & {rotation?})   h.star(cx, cy, outerR, innerR, points, style)
            h.arc(cx, cy, r0, r1, startDeg, endDeg, style)   // a band of a ring; r0 = 0 → pie slice; 0° = right, 90° = down, so a rainbow arch over (cx,cy) is 180 → 360
            h.line(x1, y1, x2, y2, {color, width})   h.path(points, {color, width, closed?})   h.curve(points, {color, width, closed?})  // smooth through points
            h.brush([[x, y, pressure], …], size, fill)   // a tapered pressure stroke like the Brush tool
            h.text(x, y, content, {size, color, font, bold, italic, align, width})
            h.group(elements)   h.instance(symbolId, x, y, {loop})
            points may be [x,y,x,y,…] or [[x,y],…]
  Colours:  h.color(css) → "rrggbbaa"   h.hsl(h 0–360, s 0–100, l 0–100, a?)   h.mix(c1, c2, t)
  Moving:   h.mat.translate(x, y)   h.mat.rotate(deg, cx?, cy?)   h.mat.scale(sx, sy?, cx?, cy?)   h.mat.compose(m1, m2, …) (m1 first)   h.mat.apply(m, x, y)
            h.transform(el, ...matrices)   // applies them after the element's current transform
            h.clone(el)                    // a deep copy with new ids (ids must stay unique; tweens pair by order)
  Timeline: h.scene(i = 0)   h.layers(scene?) (top → bottom)   h.layer(nameOrId)   h.addLayer(name, {type?, guide?, below?, above?})   h.removeLayer(nameOrId)
            h.keyframe(layer, frame, {length?, elements?, tween?, label?}) → the keyframe AT frame (created if missing; creating one inside another keyframe's span splits that span)
            h.frameAt(layer, frame) → the keyframe covering frame
            h.tween(layer, frame, "motion"|"shape", easing = "auto", channels?) → makes the keyframe at frame tween into the next keyframe (sets its length to reach it); channels = per-channel curves {x, y, rotation, scale, alpha} — e.g. {x: "linear", y: "easeOut"} = an arc
            h.easing(name)   h.symbol(name, elements) → { symbol, layer, keyframe }   h.id(prefix?)

Recipes:
- Motion tween: put an element on keyframe A, a copy (h.clone(el)) moved/scaled/rotated on keyframe B in the same stacking position, then h.tween(layer, A, "motion").
- Shape tween: shapes on keyframe A, the target shapes (same count, same stacking order) on keyframe B, then h.tween(layer, A, "shape").
- Hold the last pose: give the last keyframe a length (e.g. 12) so the animation does not end on a single frame.
- One animated thing per layer keeps tweens simple; several shapes can morph together on one layer with a shape tween.
- Example — 7 circles in a ring turning into a rainbow over 1 s (24 fps), then holding:
    const L = h.addLayer("Rainbow");
    const cx = doc.settings.width / 2, cy = doc.settings.height / 2;
    const colours = ["#ff0000","#ff8000","#ffff00","#00c000","#0080ff","#4b0082","#8f00ff"];
    h.keyframe(L, 0, { elements: colours.map((c, i) => h.circle(cx + 150 * Math.cos(i / 7 * 2 * Math.PI), cy + 150 * Math.sin(i / 7 * 2 * Math.PI), 30, { fill: c })) });
    h.keyframe(L, 24, { length: 12, elements: colours.map((c, i) => h.arc(cx, cy + 120, 200 - i * 20, 220 - i * 20, 180, 360, { fill: c })) });
    h.tween(L, 0, "shape", "easeInOut");
  then render frames [0, 6, 12, 18, 24, 30] and check.
