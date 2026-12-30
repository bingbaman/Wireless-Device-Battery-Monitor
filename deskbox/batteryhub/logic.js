function render(ctx, raw) {
  let data
  try { data = typeof raw === "string" ? JSON.parse(raw) : raw } catch {}
  const out = ctx.computed
  const updated = Date.parse(data?.updated)
  const valid = Array.isArray(data?.devices) && Number.isFinite(updated)
  const age = (Date.parse(ctx.nowIso) || Date.now()) - updated
  const stale = !valid || age > 180000
  const kinds = {mouse:"鼠标", keyboard:"键盘", headset:"耳机", gamepad:"手柄", phone:"手机"}
  const rows = (valid ? data.devices : []).filter(d => d && d.connected !== false).map(d => {
    const ok = Number.isFinite(d.percent) && d.percent >= 0 && d.percent <= 100
    const live = ok && !stale && !d.asleep && d.live !== false
    const level = ok ? d.percent + "%" : "—"
    const kind = kinds[d.kind] || "设备"
    const note = stale ? "上次读数" : d.asleep ? "休眠" : !live ? (ok ? "上次读数" : "等待数据") : d.charging ? (d.percent === 100 ? "已充满" : "充电中") : d.low ? "低电量" : "已连接"
    const color = !live ? "muted" : d.low ? "danger" : d.charging ? "cyan" : d.kind === "keyboard" ? "emerald" : "cyan"
    const display = note === "已连接" ? (d.name || kind) : kind + " · " + note
    return {name:display, level, value:ok ? d.percent : 0, color,
      short:kind + " " + (live ? level : note), live, low:live && !!d.low}
  })
  const fresh = rows.filter(x=>x.live)
  out.rows = rows
  out.summary = stale ? (valid ? "数据已过期" : "等待 BatteryHub") : rows.slice(0,2).map(r=>r.short).join("   ") || "暂无设备"
  out.minimum = fresh.length ? Math.min(...fresh.map(x=>x.value)) : 0
  out.warning = fresh.some(x=>x.low)
  out.badge = out.warning ? "低电量" : rows.length > 2 ? "+" + (rows.length - 2) : ""
  const dock = !stale && Array.isArray(data.accessories) &&
    data.accessories.some(a => a?.key === "razer:0F52" && a.connected === true)
  out.statusColor = dock ? "emerald" : "secondary"
  out.status = dock ? "雷蛇扩展坞  ·  已连接" : !valid ? "等待 BatteryHub 写入电量" : stale ? "数据已过期，请检查 BatteryHub" : "最近更新  " + (age < 60000 ? "刚刚" : Math.floor(age / 60000) + " 分钟前")
}
export function onInit(ctx) { render(ctx, ctx.state.snapshot) }
export function onSourceData(ctx, id, raw) { if (id === "battery") render(ctx, raw) }
export function onTick(ctx) { render(ctx, ctx.state.snapshot) }
