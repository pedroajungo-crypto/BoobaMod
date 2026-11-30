(function () {
  'use strict';

  const style = document.createElement('style');
  style.textContent = `
    .menu-bar_menu-bar_JcuHF { background: #a8def4 !important; color: #17384e !important; }
    .menu-bar_menu-bar_JcuHF .menu-bar_menu-bar-button_3IDN0,
    .menu-bar_menu-bar_JcuHF .menu-bar_menu-bar-item_oLDa- { color: #17384e !important; }
    .menu-bar_menu-bar_JcuHF .menu-bar_menu-bar-button_3IDN0:hover,
    .menu-bar_menu-bar_JcuHF .menu-bar_menu-bar-item_oLDa-:hover { background: rgba(0,0,0,0.09) !important; }
    #logo_img { display: none !important; }
    .whenedit-logo {
      font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
      font-weight: 850;
      font-size: 19px;
      color: #17384e;
      letter-spacing: -0.45px;
      white-space: nowrap;
    }
    .whenedit-logo b { color: #247ca5; }
  `;
  document.head.appendChild(style);

  function setLogo() {
    const img = document.getElementById('logo_img');
    if (!img) return;
    img.alt = '';
    img.title = '';
    if (img.nextElementSibling && img.nextElementSibling.classList.contains('whenedit-logo')) return;
    const span = document.createElement('span');
    span.className = 'whenedit-logo';
    span.innerHTML = 'Xoul <b>Sprite</b>';
    img.parentNode.insertBefore(span, img.nextSibling);
  }
  new MutationObserver(setLogo).observe(document.body, { childList: true, subtree: true });
  setLogo();

  function waitForVm(timeoutMs) {
    return new Promise((resolve, reject) => {
      const started = Date.now();
      (function poll() {
        if (window.vm) return resolve(window.vm);
        if (Date.now() - started > timeoutMs) return reject(new Error('Editor not ready yet.'));
        setTimeout(poll, 100);
      })();
    });
  }

  async function loadUnsandboxedExtension(filename, guardKey) {
    const vm = await waitForVm(20000);
    const manager = vm.extensionManager;
    if (!manager || typeof manager.loadExtensionURL !== 'function' || manager[guardKey]) return;
    manager[guardKey] = true;
    const extensionURL = new URL('static/extensions/' + filename, location.href).href;
    const security = manager.securityManager;
    const originalSandboxMode = security && security.getSandboxMode;
    if (!security || typeof originalSandboxMode !== 'function') {
      manager[guardKey] = false;
      throw new Error('This editor cannot load unsandboxed extensions.');
    }
    security.getSandboxMode = url => url === extensionURL
      ? Promise.resolve('unsandboxed')
      : originalSandboxMode.call(security, url);
    try {
      await manager.loadExtensionURL(extensionURL);
    } catch (error) {
      manager[guardKey] = false;
      throw error;
    } finally {
      security.getSandboxMode = originalSandboxMode;
    }
  }


  (async function loadAbyssBox() {
    try {
      const vm = await waitForVm(20000);
      const manager = vm.extensionManager;
      if (!manager || typeof manager.loadExtensionURL !== 'function' || manager.__abyssBoxLoaded) return;
      manager.__abyssBoxLoaded = true;
      try {
        await manager.loadExtensionURL(new URL('static/extensions/abyssbox.js', location.href).href);
      } catch (error) {
        manager.__abyssBoxLoaded = false;
        throw error;
      }
    } catch (error) {
      console.warn('Could not load the AbyssBox extension.', error);
    }
  })();

  (async function loadEditorExtensions() {
    const extensions = [
      ['my-blocks-plus.js', '__myBlocksPlusLoaded', 'My Blocks+'],
      ['sprite-panel.js', '__spritePanelLoaded', 'Sprite Panel'],
      ['scenes.js', '__scenesLoaded', 'Scenes'],
      ['community-spotlight.js', '__communitySpotlightLoaded', 'Community Spotlight'],
      ['better-comments.js', '__betterCommentsLoaded', 'Better Comments'],
      ['pause.js', '__pauseExtensionLoaded', 'Pause']
    ];
    for (const [filename, guardKey, name] of extensions) {
      try {
        await loadUnsandboxedExtension(filename, guardKey);
      } catch (error) {
        console.warn('Could not load the ' + name + ' extension.', error);
      }
    }
  })();

  (async function registerLibraryAssetSource() {
    try {
      const response = await fetch('library-assets/manifest.json');
      if (!response.ok) throw new Error('Library asset manifest could not be loaded.');
      const manifest = await response.json();
      const paths = new Map(manifest.map(item => [item.assetId, item.path]));
      const vm = await waitForVm(20000);
      const storage = vm.runtime.storage;
      if (storage.__whenEditLibraryAssetSource) return;
      storage.addWebSource([storage.AssetType.ImageVector, storage.AssetType.ImageBitmap, storage.AssetType.Sound], asset => {
        const path = paths.get(asset.assetId);
        return path ? new URL(path, location.origin).href : null;
      });
      storage.__whenEditLibraryAssetSource = true;
    } catch (error) {
      console.warn('Could not register local library images.', error);
    }
  })();

  (async function replaceStarterCat() {
    try {
      const vm = await waitForVm(20000);
      await new Promise(resolve => setTimeout(resolve, 1200));
      const starterAssetIds = new Set([
        'bcf454acf82e4504149f7ffe07081dbc',
        '927d672925e7b99f7813735c484c6922'
      ]);
      const target = vm.runtime.targets.find(t => !t.isStage && t.sprite &&
        (t.sprite.costumes || []).some(c => starterAssetIds.has(c.assetId) || starterAssetIds.has(c.asset?.assetId)));
      if (!target) return;

      const response = await fetch('uploads/Er.svg');
      if (!response.ok) throw new Error('Er sprite could not be loaded.');
      const storage = vm.runtime.storage;
      const bytes = new Uint8Array(await response.arrayBuffer());
      const asset = storage.createAsset(
        storage.AssetType.ImageVector,
        storage.DataFormat.SVG,
        bytes,
        null,
        true
      );

      vm.setEditingTarget(target.id);
      for (let i = target.sprite.costumes.length - 1; i >= 0; i--) vm.deleteCostume(i);
      await vm.addCostume(asset.assetId + '.svg', {
        name: 'Er',
        dataFormat: storage.DataFormat.SVG,
        bitmapResolution: 1,
        rotationCenterX: 49.4,
        rotationCenterY: 61.4,
        asset
      }, target.id);

      const soundResponse = await fetch('uploads/Er.wav');
      if (!soundResponse.ok) throw new Error('Er sound could not be loaded.');
      const soundBytes = new Uint8Array(await soundResponse.arrayBuffer());
      const soundAsset = storage.createAsset(
        storage.AssetType.Sound,
        storage.DataFormat.WAV,
        soundBytes,
        null,
        true
      );
      if (!(target.sprite.sounds || []).some(sound => sound.assetId === soundAsset.assetId)) {
        await vm.addSound({
          name: 'Er',
          dataFormat: 'wav',
          format: '',
          rate: 48000,
          sampleCount: 36766,
          assetId: soundAsset.assetId,
          md5: soundAsset.assetId + '.wav',
          asset: soundAsset
        });
      }
      if (typeof vm.renameSprite === 'function') vm.renameSprite(target.id, 'Er');
      vm.setEditingTarget(target.id);
    } catch (error) {
      console.warn('Could not replace starter sprite with Er.', error);
    }
  })();

  // Compact transport controls built from the supplied artwork.
  let transportState = 'stopped';
  function updateTransportState() {
    document.querySelectorAll('.whenedit-transport-button').forEach(button => {
      const active = (button.dataset.action === 'pause' && transportState === 'paused') ||
        (button.dataset.action === 'go' && transportState === 'running');
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  function mountTransport() {
    const host = document.querySelector('.controls_controls-container_2xinB');
    if (!host) return;
    host.querySelectorAll('.green-flag_green-flag_1kiAo, .stop-all_stop-all_1Y8P9').forEach(el => { el.style.display = 'none'; });
    if (!host.querySelector('.whenedit-transport')) {
      const bar = document.createElement('div');
      bar.className = 'whenedit-transport';
      const controls = [
        ['go', 'Go', 'images/control-go.png'],
        ['pause', 'Pause', 'images/control-pause.png'],
        ['resume', 'Resume', 'images/control-resume.png'],
        ['stop', 'Stop', 'images/control-stop.png']
      ];
      for (const [action, label, src] of controls) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'whenedit-transport-button';
        button.dataset.action = action;
        button.setAttribute('aria-label', label);
        button.setAttribute('aria-pressed', 'false');
        button.title = label;
        const icon = document.createElement('img');
        icon.src = src;
        icon.alt = '';
        button.appendChild(icon);
        button.addEventListener('click', async () => {
          try {
            const vm = await waitForVm(5000);
            if (action === 'go') {
              vm.start();
              vm.greenFlag();
              transportState = 'running';
            } else if (action === 'pause') {
              if (typeof vm.runtime.stop === 'function') vm.runtime.stop();
              transportState = 'paused';
            } else if (action === 'resume') {
              if (typeof vm.runtime.start === 'function') vm.runtime.start();
              transportState = 'running';
            } else {
              vm.stopAll();
              transportState = 'stopped';
            }
            updateTransportState();
          } catch (error) {
            console.warn('Transport control could not reach the editor.', error);
          }
        });
        bar.appendChild(button);
      }
      host.appendChild(bar);
    }
    updateTransportState();
  }
  const transportStyle = document.createElement('style');
  transportStyle.textContent = '.whenedit-transport{display:flex;align-items:center;gap:4px;margin-left:4px;padding:2px 5px;border-radius:9px;background:rgba(255,255,255,.72);box-shadow:0 1px 4px rgba(18,52,72,.14)}.whenedit-transport-button{width:34px;height:34px;display:grid;place-items:center;padding:4px;border:0;border-radius:7px;background:transparent;cursor:pointer;transition:background .15s,transform .15s}.whenedit-transport-button img{width:25px;height:25px;object-fit:contain}.whenedit-transport-button:hover{background:rgba(34,94,122,.12);transform:translateY(-1px)}.whenedit-transport-button:focus-visible{outline:2px solid #247ca5;outline-offset:1px}.whenedit-transport-button.is-active{background:rgba(34,94,122,.16)}@media(max-width:600px){.whenedit-transport{gap:1px;margin-left:1px;padding:2px}.whenedit-transport-button{width:30px;height:30px}.whenedit-transport-button img{width:22px;height:22px}}';
  document.head.appendChild(transportStyle);
  new MutationObserver(mountTransport).observe(document.body, { childList: true, subtree: true });
  mountTransport();
})();