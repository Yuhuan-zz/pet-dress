/**
 * pet-dress —— 浏览器半端：在 DSH 设置里开一页自己的「换装」。
 *
 * 自注册脚本：DSH 读 package.json 的 exports["./client"]，把它交给
 * window.__ModuleLoader__.load（id 必须等于包名）。
 *
 * 页面通过本插件宿主半端的 /pet-dress/{state,switch,mode} 接口读写：
 *   GET  /pet-dress/state            当前模式 + 可切换的全部宠物
 *   POST /pet-dress/switch  {id}     按当前模式换装 / 开关
 *   POST /pet-dress/mode    {mode}   切 single / multi
 */
window.__ModuleLoader__.load({
  id: 'pet-dress',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const API = '/pet-dress';

    const CSS = `
.pd-page { padding: 4px 0 24px; color: var(--dsw-alias-label-primary); font-size: 14px; line-height: 1.6; max-width: 820px; }
.pd-title { font-size: 24px; font-weight: 600; margin: 0 0 4px; }
.pd-sub { color: var(--dsw-alias-label-secondary); margin: 0 0 20px; }
.pd-h { font-size: 15px; font-weight: 600; margin: 22px 0 10px; }
.pd-mode { display: flex; gap: 10px; flex-wrap: wrap; }
.pd-mode-btn { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); border-radius: 10px; padding: 10px 14px; cursor: pointer; text-align: left; min-width: 190px; font-size: 14px; }
.pd-mode-btn:hover { background: var(--dsw-alias-interactive-bg-hover); }
.pd-mode-btn.on { border-color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); }
.pd-mode-btn small { display: block; color: var(--dsw-alias-label-tertiary); font-size: 12px; margin-top: 2px; }
.pd-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
.pd-card { border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); border-radius: 12px; padding: 14px 16px; cursor: pointer; text-align: left; color: inherit; display: flex; flex-direction: column; gap: 4px; font: inherit; }
.pd-card:hover { background: var(--dsw-alias-interactive-bg-hover); }
.pd-card.on { border-color: var(--dsw-alias-brand-primary); }
.pd-card:disabled, .pd-mode-btn:disabled { opacity: .6; cursor: default; }
.pd-card-name { font-size: 15px; font-weight: 600; }
.pd-card-meta { font-size: 12px; color: var(--dsw-alias-label-tertiary); }
.pd-badge { display: inline-block; font-size: 11px; padding: 1px 8px; border-radius: 999px; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); margin-left: 8px; vertical-align: middle; }
.pd-note { font-size: 12px; color: var(--dsw-alias-label-tertiary); margin-top: 16px; }
.pd-warn { background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; padding: 10px 12px; color: var(--dsw-alias-label-secondary); margin: 10px 0; }
.pd-err { color: #e5484d; font-size: 12px; margin-top: 8px; }
.pd-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.pd-link { border: none; background: transparent; color: var(--dsw-alias-brand-primary); cursor: pointer; font-size: 12px; padding: 0; }
`;

    function Panel() {
      const [state, setState] = React.useState(null);
      const [err, setErr] = React.useState('');
      const [busy, setBusy] = React.useState(false);

      const load = React.useCallback(async () => {
        try {
          const res = await fetch(API + '/state', { cache: 'no-store' });
          const data = await res.json();
          if (!data || !data.ok) throw new Error((data && (data.reason || data.message)) || '读取失败');
          setState(data);
          setErr('');
        } catch (e) {
          setErr('读取换装状态失败：' + (e && e.message ? e.message : e));
        }
      }, []);

      React.useEffect(() => {
        load();
      }, [load]);

      const post = async (path, body) => {
        if (busy) return;
        setBusy(true);
        setErr('');
        try {
          const res = await fetch(API + path, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          });
          const data = await res.json();
          if (data && data.ok) setState(data);
          else setErr((data && (data.message || data.reason)) || '操作失败');
        } catch (e) {
          setErr('操作失败：' + (e && e.message ? e.message : e));
        } finally {
          setBusy(false);
        }
      };

      if (!state) {
        return h('div', { className: 'pd-page' },
          h('h2', { className: 'pd-title' }, '换装'),
          err ? h('div', { className: 'pd-warn' }, err) : h('div', { className: 'pd-sub' }, '正在读取…'));
      }

      const kinds = state.kinds || [];
      return h('div', { className: 'pd-page' },
        h('div', { className: 'pd-row' },
          h('div', null,
            h('h2', { className: 'pd-title' }, '换装'),
            h('p', { className: 'pd-sub' }, '点一套就换上，不用再翻 dsh-pet 的桌宠配置。')),
          h('button', { className: 'pd-link', type: 'button', onClick: load, disabled: busy }, '刷新')),

        !state.alive
          ? h('div', { className: 'pd-warn' }, '没检测到 dsh-pet——先把 dsh-pet 装进同一个 profile，换装才会工作。')
          : null,

        h('div', { className: 'pd-h' }, '换装模式'),
        h('div', { className: 'pd-mode' },
          h('button', {
            type: 'button',
            className: 'pd-mode-btn' + (state.mode === 'single' ? ' on' : ''),
            disabled: busy || !state.alive,
            onClick: () => post('/mode', { mode: 'single' }),
          }, '单套换装', h('small', null, '一次穿一套，其余收起（默认）')),
          h('button', {
            type: 'button',
            className: 'pd-mode-btn' + (state.mode === 'multi' ? ' on' : ''),
            disabled: busy || !state.alive,
            onClick: () => post('/mode', { mode: 'multi' }),
          }, '多只同屏', h('small', null, '每套单独开 / 关，可以同时显示'))),

        h('div', { className: 'pd-h' }, '衣服'),
        kinds.length === 0
          ? h('div', { className: 'pd-warn' }, '还没有扫到任何宠物实例。')
          : h('div', { className: 'pd-grid' },
              kinds.map((k) => h('button', {
                key: k.id,
                type: 'button',
                className: 'pd-card' + (k.active ? ' on' : ''),
                disabled: busy || !state.alive,
                onClick: () => post('/switch', { id: k.id }),
              },
                h('span', { className: 'pd-card-name' },
                  k.name,
                  k.active ? h('span', { className: 'pd-badge' }, '显示中') : null),
                h('span', { className: 'pd-card-meta' }, k.kind === 'main' ? 'dsh-pet 内置' : k.kind)))),

        h('div', { className: 'pd-note' },
          '右键桌宠 →「更多」里也能换装。名字和显示位置仍在 dsh-pet 的「桌宠配置」里改；',
          '那页的「种类」标签会列出这几套，是 dsh-pet 自己扫目录扫出来的。'),
        err ? h('div', { className: 'pd-err' }, err) : null,
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        const style = document.createElement('style');
        style.setAttribute('data-plugin-css', 'pet-dress');
        style.textContent = CSS;
        document.head.appendChild(style);
        ctx.effect(() => () => style.remove(), 'pet-dress: 设置页样式');

        const slots = (typeof ctx.get === 'function' ? ctx.get('slots') : undefined) || ctx.slots;
        if (!slots) return;
        slots.inject('settings.section', () => slots.register({
          name: 'settings.section',
          id: 'pet-dress',
          order: 40,
          label: '换装',
        }, () => h(Panel)));
      },
    };
  },
});
