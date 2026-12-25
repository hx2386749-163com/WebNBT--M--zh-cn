/**
 * I18n.js —— 界面文案字典（中文）
 * 所有用户可见文字集中在此处，便于后续扩展多语言。
 * 注释中保留了原英文文案，方便与上游对照。
 */
var I18n = (function() {
  var strings = {
    /* 页面与顶栏 */
    'app.title':            'NBT 编辑器',                 /* NBT Editor */
    'drop.title':           '拖放文件到此处',              /* Drop file here */
    'drop.or':              '或选择文件',                  /* or select file */
    'drop.mobileHint':      '手机上请点击「选择文件」',      /* — */
    'drop.select':          '选择文件',                    /* (input file) */
    'contact.prefix':       '反馈问题？',                  /* Feedback? */
    'contact.link':         '联系作者',                    /* Contact me */

    'btn.open':             '打开',                        /* Open */
    'btn.save':             '保存',                        /* Save */
    'btn.actions':          '操作',                        /* — */
    'btn.hexShow':          '显示十六进制',                /* < */
    'btn.hexHide':          '隐藏十六进制',                /* > */
    'search.placeholder':   '搜索…',                      /* Search... */
    'hex.data':             '数据',                        /* data */

    /* 通用操作 */
    'common.cancel':        '取消',
    'common.back':          '返回',
    'common.ok':            '确定',
    'action.title':         '选择操作',
    'action.noSelection':   '请先选择一个节点',
    'action.submenuHint':   '选择类型',

    /* 菜单项 */
    'menu.new':             '新建',                        /* New */
    'menu.add':             '添加',                        /* Add */
    'menu.changeElement':   '修改元素类型',                /* Change Element Type */
    'menu.editValue':       '编辑值…',                    /* Edit value... */
    'menu.setTrue':         '设为真',                      /* Set True */
    'menu.setFalse':        '设为假',                      /* Set False */
    'menu.changeType':      '修改类型',                    /* Change Type */
    'menu.rename':          '重命名…',                    /* Rename... */
    'menu.name':            '命名…',                      /* Name... */
    'menu.renameEmpty':     '重命名为「空」',              /* Rename to "" */
    'menu.nameEmpty':       '命名为「空」',                /* Name "" */
    'menu.setUnnamed':      '设为未命名',                  /* Set unnamed */
    'menu.delete':          '删除',                        /* Delete */

    /* 弹窗与提示 */
    'browser.behind':       '浏览器版本过旧。\n请使用较新版本的 Firefox、Chrome 或 Opera。',
                                                        /* Your browser is behind. Please use a recent version... */
    'browser.blocked':      '1) 浏览器不受支持，\n2) 它阻止了弹窗提示。',
                                                        /* 1) Your browser sucks, 2) It blocks alert. */
    'parse.failed':         '无法解析该文件。\n如果确认这是 NBT 文件，请反馈此问题。\n\n点击「确定」联系开发者。',
                                                        /* Could not parse your file... */
    'edit.newValue':        '输入新值',                    /* New value? */
    'save.started':         '已开始下载文件',
    'save.noFile':          '请先打开一个 NBT 文件',
    'save.wechatTip':       '微信内无法直接下载，请点击右上角「···」，选择「在浏览器中打开」后再保存。',
    'save.iosTip':          'iOS 上下载可能受限，可在新页面打开预览后长按保存。',
    'save.unsupported':     '当前浏览器不支持直接下载，可尝试在新页面打开预览。',
    'save.openPreview':     '打开预览页',
    'load.done':            '文件已加载',
    'tip.wechat':           '建议在浏览器中打开，以获得完整的编辑与保存功能。',

    /* 标签类型显示名（仅用于界面，逻辑键名保持不变） */
    'type.EndTag':          '结束标签',
    'type.ByteTag':         '字节',
    'type.ShortTag':        '短整型',
    'type.IntTag':          '整型',
    'type.LongTag':         '长整型',
    'type.FloatTag':        '浮点',
    'type.DoubleTag':       '双精度',
    'type.ByteArrayTag':    '字节数组',
    'type.StringTag':       '字符串',
    'type.ListTag':         '列表',
    'type.CompoundTag':     '复合',
    'type.IntArrayTag':     '整型数组',
    'type.LongArrayTag':    '长整型数组',
    'type.unknown':         '未知类型',

    /* 树显示 */
    'tree.unnamed':         '（未命名）',                  /* (unnamed) */
    'tree.listUnit':        '条目',
    'tree.intUnit':         '整数',
    'tree.longUnit':        '长整数',
    'tree.byteUnit':        '字节'
  };

  this.t = function(key) {
    var s = strings[key];
    if(s === undefined) return key;
    if(arguments.length > 1) {
      var args = Array.prototype.slice.call(arguments, 1);
      return s.replace(/\{(\d+)\}/g, function(m, i) {
        return args[+i] === undefined ? m : args[+i];
      });
    }
    return s;
  };

  this.typeName = function(key) {
    return strings['type.' + key] || strings['type.unknown'];
  };

  return this;
})();
