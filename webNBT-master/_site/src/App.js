const DEP_EMSCRIPTEN = 'emscripten';
const DEP_WINDOW     = 'window';

var Dependencies = (function() {
  var queue = [];
  var callbacks = [];

  function fireReady() {
    callbacks.forEach(function(cb) { cb(); });
  }

  this.onReady = function(cb) { callbacks.push(cb); };
  this.waitFor = function(name) { queue.push(name); };
  this.handleLoaded = function(name) {
    var index = queue.indexOf(name);
    if(index !== -1) queue.splice(index, 1);
    if(queue.length == 0) fireReady();
  };

  return this;
})();

Dependencies.waitFor(DEP_EMSCRIPTEN);
Dependencies.waitFor(DEP_WINDOW);

Dependencies.onReady(function() {
  TagLibrary.setupTagMethods();
  App.bootstrap();
});

// - - -

var App = (function() {
  this.runsInSafari = null;

  this.selectedTag = null;
  this.selectedNode = null;
  this.hexviewShown = true;

  const DATAMODE_COMPRESSED = 'compressed';
  const DATAMODE_UNCOMPRESSED = 'uncompressed';

  this.dataMode = null;

  // jsTree variables
  this.treeElement = null;
  this.treeRef = null;
  this.treeData = "";

  // methods
  this.bootstrap = function() {
    applyI18n();
    App.checkBrowser();
    App.setupJSTree();
    App.setupMobileInteractions();

    if(Device.isWeChat) App.showTip(I18n.t('tip.wechat'));
  };

  /* ---------- 文案注入 ---------- */

  function applyI18n() {
    document.title = I18n.t('app.title');
    each('[data-i18n-value]', function(el) {
      el.value = I18n.t(el.getAttribute('data-i18n-value'));
    });
    each('[data-i18n-placeholder]', function(el) {
      el.setAttribute('placeholder', I18n.t(el.getAttribute('data-i18n-placeholder')));
    });
    each('[data-i18n-text]', function(el) {
      el.textContent = I18n.t(el.getAttribute('data-i18n-text'));
    });
  }

  function each(selector, fn) {
    var list = document.querySelectorAll(selector);
    for(var i = 0; i < list.length; ++i) fn(list[i]);
  }

  /* ---------- 浏览器与设备 ---------- */

  this.checkBrowser = function() {
    try {
      !!new Blob; // 检测 Blob 支持。
    } catch(e) {
      try {
        alert(I18n.t('browser.behind'));
      } catch(e2) {
        document.write(I18n.t('browser.blocked'));
      }
    }

    App.runsInSafari = Device.isSafari;
  };

  /**
   * 触屏交互层：桌面仍用 jstree 的右键菜单与双击编辑；
   * 移动端补上「操作」按钮与 500ms 长按，替代 contextmenu / dblclick。
   */
  this.setupMobileInteractions = function() {
    if(!Device.isMobile) return;

    // 小屏默认收起十六进制视图，把空间留给树。
    document.body.classList.add('hide-hexview');
    App.hexviewShown = false;
    App.updateToggleHexviewButton();

    // 顶栏在窄屏可能换行，用实测高度给内容区定位，避免遮挡。
    var syncLayout = function() {
      var bar = document.getElementById('topbar');
      var screen = document.getElementById('screen');
      if(bar && screen) screen.style.top = bar.offsetHeight + 'px';
    };
    syncLayout();
    window.addEventListener('resize', syncLayout);
    window.addEventListener('orientationchange', function() { setTimeout(syncLayout, 200); });

    var timer = null;
    var cancel = function() { clearTimeout(timer); timer = null; };

    App.treeElement.on('touchstart', '.jstree-anchor', function(event) {
      cancel();
      var nodeId = $(event.currentTarget).closest('li').attr('id');
      timer = setTimeout(function() {
        var node = App.treeRef.get_node(nodeId);
        if(node) App.openActionSheet(node);
        timer = null;
      }, 500);
    });
    App.treeElement.on('touchend touchmove touchcancel', '.jstree-anchor', cancel);

    document.addEventListener('keydown', function(e) {
      if(e.key === 'Escape') App.closeActionSheet();
    });
  };

  /* ---------- 提示条 ---------- */

  this.showTip = function(text, actionLabel, actionFn) {
    var el = document.getElementById('toast');
    if(!el) return;
    clearTimeout(App._toastTimer);

    while(el.firstChild) el.removeChild(el.firstChild);
    var span = document.createElement('span');
    span.textContent = text;
    el.appendChild(span);

    var hide = function() { el.classList.remove('show'); };
    if(actionLabel) {
      var btn = document.createElement('button');
      btn.textContent = actionLabel;
      btn.onclick = function() { hide(); if(actionFn) actionFn(); };
      el.appendChild(btn);
    }
    el.classList.add('show');
    App._toastTimer = setTimeout(hide, actionLabel ? 9000 : 3500);
  };

  /* ---------- 树与十六进制视图 ---------- */

  this.refreshTree = function() {
    App.treeData = TagLibrary.createTree();
    App.treeRef.refresh();

    App.updateHexview();
  };

  this.toggleHexview = function(btn) {
    App.hexviewShown = !document.body.classList.toggle("hide-hexview");
    if(App.hexviewShown) App.updateHexview();
    App.updateToggleHexviewButton();
  };

  this.updateToggleHexviewButton = function() {
    var btn = document.getElementById('toggle_hexview_btn');
    if(btn) btn.value = I18n.t(App.hexviewShown ? 'btn.hexHide' : 'btn.hexShow');
  };

  /* ---------- 打开与保存 ---------- */

  function tryMode(data, mode, isNamed) {
    var fn = mode == DATAMODE_COMPRESSED ? 'deserializeCompressed' : 'deserialize';
    try {
      TagLibrary.setRootTag(Module.Tag[fn](data, isNamed, -1));
      App.dataMode = mode;

      App.refreshTree();

      return true;
    } catch(e) {
      console.log(e);
      return false;
    }
  }

  this.loadData = function(data) {
    if(tryMode(data, DATAMODE_COMPRESSED, true)) return;
    if(tryMode(data, DATAMODE_COMPRESSED, false)) return;
    if(tryMode(data, DATAMODE_UNCOMPRESSED, true)) return;
    if(tryMode(data, DATAMODE_UNCOMPRESSED, false)) return;

    if(confirm(I18n.t('parse.failed')))
      location.href = "http://irath96.github.io/contact/";
  };

  this.save = function() {
    if(App.dataMode === null) {
      App.showTip(I18n.t('save.noFile'));
      return;
    }

    var type = "application/octet-stream";
    if(App.runsInSafari) type = "application/binary"; // Safari 对标准 MIME 支持不佳。

    var data = Module.Tag[App.dataMode == DATAMODE_COMPRESSED ? 'serializeCompressed' : 'serialize'](TagLibrary.tagHash[1], -1);
    var bytes = new Uint8Array(data.length);
    for(var i = 0; i < data.length; ++i) bytes[i] = data.charCodeAt(i);

    App.downloadBlob(new Blob([ bytes ], { type:type }), lastFilename);
  };

  /** 移动端下载三级回退：saveAs → 预览页 → 微信内引导用浏览器打开 */
  this.downloadBlob = function(blob, filename) {
    var ok = false;
    try { saveAs(blob, filename); ok = true; } catch(e) { ok = false; }

    if(Device.isWeChat) {
      App.showTip(I18n.t('save.wechatTip'));
      return;
    }
    if(Device.isIOS) {
      App.showTip(I18n.t('save.iosTip'), I18n.t('save.openPreview'), function() {
        App.openPreview(blob);
      });
      return;
    }
    if(!ok) {
      App.showTip(I18n.t('save.unsupported'), I18n.t('save.openPreview'), function() {
        App.openPreview(blob);
      });
      return;
    }
    App.showTip(I18n.t('save.started'));
  };

  this.openPreview = function(blob) {
    try {
      var url = (window.URL || window.webkitURL).createObjectURL(blob);
      window.open(url, '_blank');
    } catch(e) {
      App.showTip(I18n.t('save.unsupported'));
    }
  };

  /* ---------- 节点编辑 ---------- */

  function nodeEditValue(node, isNew) {
    var tag = TagLibrary.tagHash[node.data.tagId];

    if(tag.isEditable()) {
      var value = prompt(I18n.t('edit.newValue'), tag.getJSValue());
      if((value === null || value === '') && !isNew) return;

      if(tag.usesNumericValues()) value = Number(value);
      tag.setJSValue(value);

      App.updateHexview();
    }

    App.treeRef.set_text(node, tag.toString(node.data.key));
  }

  function typeSubmenu(makeAction) {
    var submenu = {};
    for(var type in TagLibrary.typeMap) {
      if(!TagLibrary.typeMap.hasOwnProperty(type)) continue;
      submenu[type] = {
        "icon" : 'nbt-icon ' + type.toLowerCase(),
        "label" : I18n.typeName(type),
        "action" : makeAction(TagLibrary.typeMap[type])
      };
    }
    return submenu;
  }

  function actionsForNode(node) {
    var tag = TagLibrary.tagHash[node.data.tagId];
    var actions = {};

    if(tag instanceof Module.CompoundTag) {
      var makeAction = function(type) {
        return function() {
          var myTagId = ++tagId;
          TagLibrary.tagHash[tagId] = Module.makeTag(type);

          var icon = 'nbt-icon ' + TagLibrary.tagHash[tagId].constructor.name.toLowerCase();
          var nnode = App.treeRef.create_node(node, {
            icon:icon,
            text:"",
            data:{ tagId:myTagId, isRoot:false, parentTagId:node.data.tagId }
          }, "first");

          App.treeRef.edit(nnode);
        };
      };

      actions["create"] = {
        "label": I18n.t('menu.new'),
        "submenu" : typeSubmenu(makeAction)
      };
    } else if(tag instanceof Module.ListTag) {
      actions["add"] = {
        "label": I18n.t('menu.add'),
        "action": function() {
          tag.addElement();

          App.refreshTree();
          App.updateHexview();
        }
      };

      var makeAction = function(type) {
        return function() {
          var tagWasEmpty = tag.getCount() == 0;
          if(!tagWasEmpty) tag.clear();
          tag.setEntryKind(type);

          if(tagWasEmpty) App.treeRef.set_text(node, tag.toString(node.data.key));
          else App.refreshTree();

          App.updateHexview();
        };
      };

      actions["change_element_type"] = {
        "separator_after" : true,
        "label": I18n.t('menu.changeElement'),
        "submenu" : typeSubmenu(makeAction)
      };
    } else
      actions["edit"] = {
        "label": I18n.t('menu.editValue'),
        "action": function() {
          nodeEditValue(node);
        }
      };

    if(tag instanceof Module.ByteTag) {
      var setByte = function(value) {
        tag.setValue(value);
        App.treeRef.set_text(node, tag.toString(node.data.key));
        App.updateHexview();
      };

      actions["set_true"] = {
        "separator_before" : true,
        "label": I18n.t('menu.setTrue'),
        "action": function() { setByte(1); }
      };

      actions["set_false"] = {
        "separator_after" : true,
        "label": I18n.t('menu.setFalse'),
        "action": function() { setByte(0); }
      };
    }

    /* 修改类型 */

    var parentTag = TagLibrary.tagHash[node.data.parentTagId];
    if(parentTag instanceof Module.CompoundTag || parentTag === undefined) {
      var makeAction = function(type) {
        return function() {
          var ntag = Module.makeTag(type);
          TagLibrary.tagHash[node.data.tagId] = ntag;

          if(parentTag !== undefined)
            parentTag.getValuePtr().set(node.data.key, ntag);

          ntag.setHasName(true);
          ntag.setName(node.data.key);

          var icon = 'nbt-icon ' + ntag.constructor.name.toLowerCase();
          node.icon = icon;

          App.treeRef.set_text(node, ntag.toString(node.data.key));

          if(node.children.length > 0) App.refreshTree();

          App.updateHexview();
        };
      };

      actions["change_type"] = {
        "separator_after" : true,
        "label": I18n.t('menu.changeType'),
        "submenu" : typeSubmenu(makeAction)
      };
    }

    /* 其他操作 */

    if(tag.hasName() || node.data.isRoot) {
      actions["rename"] = {
        "label": (tag.hasName() ? I18n.t('menu.rename') : I18n.t('menu.name')),
        "action": function() {
          App.treeRef.settings.core.force_text = true;
          App.treeRef.edit(node, TagLibrary.tagHash[node.data.tagId].getName());
        }
      };

      if(!tag.hasName() || tag.getName() != '')
        actions["rename_empty"] = {
          "label": (tag.hasName() ? I18n.t('menu.renameEmpty') : I18n.t('menu.nameEmpty')),
          "action": function() {
            var tag = TagLibrary.tagHash[node.data.tagId];
            tag.setHasName(true);
            tag.setName("");

            var parentTag = TagLibrary.tagHash[node.data.parentTagId];
            if(parentTag) {
              var phash = parentTag.getValuePtr();

              phash.rename(node.data.key, "");
              node.data.key = "";
            }

            App.treeRef.set_text(node, tag.toString(node.data.key));

            App.updateHexview();
          }
        };
    }

    if(node.data.isRoot) {
      if(tag.hasName())
        actions["set_unnamed"] = {
          "label": I18n.t('menu.setUnnamed'),
          "action": function() {
            var tag = TagLibrary.tagHash[node.data.tagId];
            tag.setHasName(false);

            App.treeRef.set_text(node, tag.toString(node.data.key));

            App.updateHexview();
          }
        };
    } else {
      actions["delete"] = {
        "separator_before": true,
        "label": I18n.t('menu.delete'),
        "action": function() {
          var parentTag = TagLibrary.tagHash[node.data.parentTagId];
          if(parentTag instanceof Module.CompoundTag) {
            parentTag.getValuePtr().remove(node.data.key);
            App.treeRef.delete_node(node);
          } else {
            // ListTag
            parentTag.remove(node.data.key);
            App.refreshTree();
          }

          App.updateHexview();
        }
      };
    }

    return actions;
  }

  /* ---------- 触屏操作面板（替代右键菜单） ---------- */

  var sheetStack = [];
  var sheetOpenedAt = 0;

  this.openActionSheet = function(node) {
    if(!node || !node.data) {
      App.showTip(I18n.t('action.noSelection'));
      return;
    }
    sheetStack = [{ title: I18n.t('action.title'), items: actionsForNode(node) }];
    renderActionSheet();
    sheetOpenedAt = Date.now();
    document.getElementById('action_sheet_mask').classList.add('open');
  };

  this.closeActionSheet = function() {
    var mask = document.getElementById('action_sheet_mask');
    if(mask) mask.classList.remove('open');
    sheetStack = [];
  };

  function renderActionSheet() {
    var sheet = document.getElementById('action_sheet');
    var level = sheetStack[sheetStack.length - 1];
    if(!level) return;

    var html = '<h3>' + escapeHtml(level.title) + '</h3><ul>';
    for(var key in level.items) {
      if(!level.items.hasOwnProperty(key)) continue;
      var it = level.items[key];
      if(!it) continue;
      if(it.separator_before) html += '<li class="sep"></li>';
      html += '<li data-key="' + escapeHtml(key) + '">' +
              (it.icon ? '<i class="' + escapeHtml(it.icon) + '"></i>' : '') +
              escapeHtml(it.label || key) +
              (it.submenu ? '<span class="chev">›</span>' : '') + '</li>';
      if(it.separator_after) html += '<li class="sep"></li>';
    }
    if(sheetStack.length > 1)
      html += '<li data-back="1" class="back">' + escapeHtml(I18n.t('common.back')) + '</li>';
    html += '</ul><button class="sheet-cancel">' + escapeHtml(I18n.t('common.cancel')) + '</button>';
    sheet.innerHTML = html;

    sheet.onclick = function(e) {
      var target = e.target;
      if(target.className && String(target.className).indexOf('sheet-cancel') !== -1) {
        App.closeActionSheet();
        return;
      }
      var li = target;
      while(li && li !== sheet && li.nodeName !== 'LI') li = li.parentNode;
      if(!li || li === sheet) return;

      if(li.getAttribute('data-back')) {
        sheetStack.pop();
        renderActionSheet();
        return;
      }
      var key = li.getAttribute('data-key');
      if(!key) return;
      var item = level.items[key];
      if(!item) return;

      if(item.submenu) {
        sheetStack.push({ title: item.label, items: item.submenu });
        renderActionSheet();
        return;
      }
      App.closeActionSheet();
      if(item.action) item.action({ item:item, reference:null });
    };
  }

  /* ---------- 搜索与 jstree ---------- */

  function setupSearchField() {
    var to = false;
    $('#search_field').on('input keyup', function () {
      if(to) { clearTimeout(to); }
      to = setTimeout(function () {
        var v = $('#search_field').val();
        $('#tree').jstree(true).search(v);
      }, 250);
    });
  }

  this.setupJSTree = function() {
    setupSearchField();

    (App.treeElement = $('#tree')).jstree({
      "plugins" : [ "contextmenu", "search" ], // , "dnd" ],
      'core' : {
        "check_callback" : true,
        'data' : function(obj, cb) { return cb(App.treeData); }
      },
      "contextmenu": {
        "items": actionsForNode
      }
    });

    App.treeRef = App.treeElement.jstree(true);

    App.treeElement.bind("dblclick.jstree", function(event) {
      var nodeId = $(event.target).closest("li")[0].id;
      var node = App.treeRef.get_node(nodeId);

      nodeEditValue(node);
    });

    App.treeElement.on('changed.jstree', function (e, data) {
      var i, j, r = [];
      for(i = 0, j = data.selected.length; i < j; i++)
        r.push(data.instance.get_node(data.selected[i]));

      var tag = undefined;
      if(r.length > 0) {
        tag = TagLibrary.tagHash[r[0].data.tagId];
        App.selectedNode = r[0];
      } else {
        App.selectedNode = null;
      }

      App.selectedTag = tag;
      App.updateHexview();
    });

    App.treeElement.bind('rename_node.jstree', function(r, e) {
      App.treeRef.settings.core.force_text = false;

      var tag = TagLibrary.tagHash[e.node.data.tagId];

      tag.setHasName(true);
      tag.setName(e.text);

      if(!e.node.data.isRoot) {
        // 新建节点并完成命名
        var parentTag = TagLibrary.tagHash[e.node.data.parentTagId];
        var phash = parentTag.getValuePtr();

        if(e.node.data.key) phash.rename(e.node.data.key, e.text);
        else { // 刚创建的节点
          phash.set(e.text, tag);
          nodeEditValue(e.node, true);
        }

        e.node.data.key = e.text;
      }

      App.treeRef.set_text(e.node, tag.toString(e.node.data.key));

      App.updateHexview();
    });

    var mask = document.getElementById('action_sheet_mask');
    if(mask) {
      mask.addEventListener('click', function(e) {
        // 长按唤起面板后，touchend 会紧接着派发一次 click；忽略它，避免刚打开就被关掉。
        if(e.target === mask && Date.now() - sheetOpenedAt > 400) App.closeActionSheet();
      });
    }
  };

  // - - -

  this.updateHexview = function() {
    if(!App.hexviewShown) return;

    var firstHighlightedLine = false;

    var hexStr = "";
    var rawStr = Module.Tag.serialize(TagLibrary.tagHash[1], -1);
    for(var i = 0; i < rawStr.length; ++i) {
      var chr = rawStr.charCodeAt(i);
      hexStr += (chr < 16 ? '0' : '') + chr.toString(16) + ' ';
    }

    var bytesPerRow = 12;

    var selA = App.selectedTag ? App.selectedTag.getStartIndex() : 0;
    var selB = App.selectedTag ? App.selectedTag.getEndIndex()   : 0;

    var leftStr = new HighlightedString(hexStr, [ selA * 3, selB * 3 ]);
    var rightStr = new HighlightedString(rawStr.replace(/[^\x20-\x7e]/g, '.'), [ selA, selB ]);

    var str2 = "";
    var rows = Math.ceil(rawStr.length / bytesPerRow);
    for(var i = 0; i < rows; ++i) {
      var hexPart = leftStr.substring(i * bytesPerRow * 3, (i+1) * bytesPerRow   * 3);
      var rhPart  = rightStr.substring(i * bytesPerRow, (i+1) * bytesPerRow);
      if(firstHighlightedLine === false && rhPart.indexOf('<font') !== -1)
        firstHighlightedLine = i;

      var addr = (i*bytesPerRow).toString(16);
      while(addr.length < 4) addr = '0' + addr;
      str2 += '0x' + addr + ': ' + hexPart + '| ' + rhPart + "\n";
    }

    var pre = document.querySelector('pre');
    pre.innerHTML = str2;
    if(firstHighlightedLine !== false) pre.scrollTop = Math.floor((pre.scrollHeight - 20) * firstHighlightedLine / rows);
  };

  return this;
})();
