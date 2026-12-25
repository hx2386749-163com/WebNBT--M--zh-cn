/**
 * Device.js —— 手机 UA 适配的基础判定层
 *
 * 思路：布局与交互形态由「特性检测」决定（触摸能力 / 指针精度 / 视口宽度），
 * UA 嗅探只用于识别 iOS、微信这类必须走特殊下载与文件选择路径的环境。
 * 判定结果以 class 形式挂在 <html> 上，CSS 与 App.js 都可直接使用。
 */
var Device = (function() {
  var ua = navigator.userAgent || '';
  var doc = document.documentElement;

  function maxTouchPoints() {
    return navigator.maxTouchPoints || navigator.msMaxTouchPoints || 0;
  }

  function coarsePointer() {
    if(!window.matchMedia) return false;
    try { return window.matchMedia('(pointer: coarse)').matches; }
    catch(e) { return false; }
  }

  function smallScreen() {
    if(!window.matchMedia) return false;
    try { return window.matchMedia('(max-width: 767px)').matches; }
    catch(e) { return false; }
  }

  var hasTouch = ('ontouchstart' in window) || maxTouchPoints() > 0 || coarsePointer();
  var isMobileUA = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile|windows phone|fennec|harmony/i.test(ua.toLowerCase());
  var isIOS = /iphone|ipad|ipod/i.test(ua.toLowerCase()) ||
              (/macintosh|mac os x/i.test(ua.toLowerCase()) && maxTouchPoints() > 1);
  var isWeChat = /micromessenger/i.test(ua.toLowerCase());
  var isSafari = /safari\//i.test(ua) &&
                 !/chrome|chromium|crios|opr|opera|edg|fxios|micromessenger/i.test(ua.toLowerCase());
  var isAndroid = /android/i.test(ua.toLowerCase());

  // 移动形态：UA 命中，或「有触摸 + 粗指针/小屏」
  var isMobile = isMobileUA || (hasTouch && (coarsePointer() || smallScreen()));

  var classes = [];
  if(isMobile) classes.push('is-mobile'); else classes.push('is-desktop');
  if(hasTouch) classes.push('has-touch');
  if(isIOS) classes.push('is-ios');
  if(isWeChat) classes.push('is-wechat');
  if(isAndroid) classes.push('is-android');
  if(isSafari) classes.push('is-safari');
  classes.forEach(function(c) { doc.classList.add(c); });

  this.isMobile   = isMobile;
  this.hasTouch   = hasTouch;
  this.isIOS      = isIOS;
  this.isWeChat   = isWeChat;
  this.isSafari   = isSafari;
  this.isAndroid  = isAndroid;
  this.userAgent  = ua;

  return this;
})();
