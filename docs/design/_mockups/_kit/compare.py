#!/usr/bin/env python3
"""
原型 vs 真机截图 并排对照（高保真验收，见 _mockups/FIDELITY.md）。

  python3 docs/design/_mockups/_kit/compare.py <mock.html> <屏组 id> <第几台手机，从 1 起> <真机截图.png | 路由> [输出.png] [--device=393] [--shots=<目录>]
  例：python3 docs/design/_mockups/_kit/compare.py docs/design/_mockups/08-shop/index.html list 1 subpages/shop/shop-list/index /tmp/cmp-shop-list.png
  真机截图可直接写路由（subpages/shop/shop-list/index），到 --shots 目录（默认 <仓库>/.shots/new5）找 <路由，/ 换成 __>.png。
  截图含真实企业数据：只在本机对照，不要拷进 docs/、不要提交。

做法：Chrome 无头打开 mock#s=<id>，只留第 N 台 .phone，按截图机型（默认 393×852，--device=）渲染：
真组件层用 gen-real.mjs --width=<机型宽> 临时重生成（rpx 取整规则随宽度变），机身改成同尺寸，再缩到 375 宽；
真机截图按 ICC 配置转成 sRGB（开发者工具截图带 Skia 显示配置，不转颜色会偏），再缩放到同宽；
输出 左=原型 | 中=真机 | 右=差异（两者不同处标红），各自上方标注。另打印每 50px 一档的差异行，便于定位。
依赖：Google Chrome、Python PIL（ImageCms）。
"""
import io, os, subprocess, sys, tempfile, pathlib
from PIL import Image, ImageChops, ImageCms, ImageDraw, ImageFont

CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
W, H, SCALE = 375, 812, 2


# 参考截图的模拟器机型（开发者工具 iPhone 14 Pro：393×852，状态栏 54）。.shots/new5 是 574×1244 = 393×852 × 1.46（2 倍屏 × 73% 缩放），
# 带开发者工具画的机身圆角（四角深灰），对照时两边都按 CORNER 圆角遮掉。rpx 按机型宽度取整换算，
# 所以对照时把原型也按该机型渲染：用 gen-real.mjs --width 生成该宽度的真组件层，机身改成同尺寸，再一起缩到 375 宽并排。
DEVICES = {393: (852, 54), 390: (844, 47), 375: (812, 50), 414: (896, 48)}
KIT = pathlib.Path(__file__).resolve().parent
REPO = KIT.parents[3]
SHOTS = REPO / '.shots' / 'new5'
CORNER = 44  # 机身圆角（375 宽 px），截图四角是开发者工具的机壳


def round_corners(im):
    """四角圆角外涂白（截图带机壳圆角，原型没有；不算差异）。"""
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=CORNER * SCALE, fill=255)
    return Image.composite(im, Image.new('RGB', im.size, 'white'), m)


def render_mock(src, board, idx, dev_w=375):
    src = pathlib.Path(src).resolve()
    tmp = pathlib.Path(tempfile.mkdtemp())
    shot = tmp / 'mock.png'
    dev_h, status = DEVICES.get(dev_w, (round(dev_w * 812 / 375), 50))
    html = src.read_text(encoding='utf-8')
    if dev_w != 375:
        subprocess.run(['node', str(KIT / 'gen-real.mjs'), f'--width={dev_w}', f'--out={tmp / "kit"}'], check=True, capture_output=True)
        html = html.replace('href="../_kit/real.css"', f'href="{(tmp / "kit" / "real.css").as_uri()}"')
        html = html.replace('href="../_kit/real-pages/', f'href="{(tmp / "kit" / "real-pages").as_uri()}/')
        head_h = max(status + 40, round(dev_h * 0.1))
        html = html.replace('</head>', f'<style>.phone{{width:{dev_w}px!important;height:{dev_h}px!important;--status-h:{status}px;--head-h:{head_h}px;'
                            f'--vh:{(dev_h - status - 44) / 100}px}} .phone[data-nav=custom]{{--vh:{dev_h / 100}px}}</style></head>', 1)
    js = f"""
    (function(){{
      function go(){{
        var b=document.querySelector('.board[data-s="{board}"]'); if(!b) {{ document.title='NOBOARD'; return; }}
        var ph=b.querySelectorAll('.phone')[{idx - 1}]; if(!ph) {{ document.title='NOPHONE'; return; }}
        document.querySelectorAll('.cap').forEach(function(c){{c.remove();}});
        ph.style.boxShadow='none'; ph.style.borderRadius='0';
        var st=document.createElement('style'); st.textContent='html,body{{margin:0;overflow:hidden;background:#fff}}';
        document.head.appendChild(st);
        document.body.appendChild(ph); ph.style.position='fixed'; ph.style.left='0'; ph.style.top='0'; ph.style.zIndex='9999';
        document.getElementById('stage').style.visibility='hidden';
      }}
      if(document.readyState==='complete') setTimeout(go,50); else addEventListener('load',function(){{setTimeout(go,50);}});
    }})();"""
    html = html.replace('</body>', f'<script>{js}</script></body>')
    page = src.with_name(f'.cmp-{os.getpid()}.html')
    page.write_text(html, encoding='utf-8')
    try:
        subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
                        f'--force-device-scale-factor={SCALE}', f'--window-size={dev_w},{dev_h}', '--virtual-time-budget=6000',
                        f'--screenshot={shot}', page.as_uri() + f'#s={board}'], check=True, capture_output=True, timeout=120)
    finally:
        page.unlink(missing_ok=True)
    im = Image.open(shot).convert('RGB').crop((0, 0, dev_w * SCALE, dev_h * SCALE))
    return fit375(im)


def fit375(im):
    """等比缩到 375 宽（2 倍像素），高度裁 / 补到 812。"""
    w, h = im.size
    nh = round(h * W * SCALE / w)
    im = im.resize((W * SCALE, nh), Image.LANCZOS)
    out = Image.new('RGB', (W * SCALE, H * SCALE), 'white'); out.paste(im.crop((0, 0, W * SCALE, min(nh, H * SCALE))), (0, 0))
    return out


def load_real(path):
    im = Image.open(path)
    if 'icc_profile' in im.info:
        try:
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(im.info['icc_profile'])), ImageCms.createProfile('sRGB'), outputMode='RGB')
        except Exception:
            im = im.convert('RGB')
    return fit375(im.convert('RGB'))


def main():
    if len([x for x in sys.argv[1:] if not x.startswith('--')]) < 4:
        print(__doc__); sys.exit(2)
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    opts = dict(x[2:].split('=', 1) for x in sys.argv[1:] if x.startswith('--') and '=' in x)
    src, board, idx, real = args[0], args[1], int(args[2]), args[3]
    if not real.endswith('.png'):
        real = str(pathlib.Path(opts.get('shots', SHOTS)) / (real.strip('/').replace('/', '__') + '.png'))
    out = args[4] if len(args) > 4 else f'cmp-{board}-{idx}.png'
    # --device=393（默认，参考截图的机型）：原型按该机型宽度渲染后再缩到 375；--device=375 直接按原型机身渲染
    a = render_mock(src, board, idx, int(opts.get('device', '393')))
    b = load_real(real)
    a, b = round_corners(a), round_corners(b)
    diff = ImageChops.difference(a, b).convert('L').point(lambda v: 255 if v > 40 else 0)
    red = Image.new('RGB', a.size, (230, 40, 40))
    d = Image.blend(a, b, 0.5).convert('L').convert('RGB')
    d = Image.composite(red, Image.blend(d, Image.new('RGB', a.size, 'white'), 0.6), diff)
    pad, top = 24, 56
    canvas = Image.new('RGB', (a.width * 3 + pad * 4, a.height + top + pad), (238, 240, 236))
    dr = ImageDraw.Draw(canvas)
    try:
        font = ImageFont.truetype('/System/Library/Fonts/Hiragino Sans GB.ttc', 28)
    except Exception:
        font = ImageFont.load_default()
    for i, (im, label) in enumerate([(a, f'原型 {pathlib.Path(src).parent.name}#s={board} 第{idx}台'), (b, f'真机 {pathlib.Path(real).name}'), (d, '差异（红 = 不同）')]):
        x = pad + i * (a.width + pad)
        canvas.paste(im, (x, top)); dr.text((x, 12), label, fill=(20, 20, 19), font=font)
    canvas.save(out)
    # 逐档差异比例
    px = diff.load(); rows = []
    for y0 in range(0, a.height, 100):
        n = sum(1 for y in range(y0, min(y0 + 100, a.height), 2) for x in range(0, a.width, 2) if px[x, y])
        rows.append(f'{y0 // SCALE:4d}px {n * 400 // (a.width * 100):3d}%')
    print(out)
    print('差异（每 50px 一档，红像素占比）：' + ' · '.join(rows))


if __name__ == '__main__':
    main()
