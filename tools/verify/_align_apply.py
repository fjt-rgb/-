"""
管理模块「企业微信原生小程序」视觉对齐 —— 通用批量规则脚本
口径（与已完成的 接龙 / 卡券 / 素材 / 任务 模块一致）：
  · 不改框架（结构、卡片划分、模块顺序、入口一律照旧）
  · 不改颜色（品牌青 / 模块橙 / 灰阶全部保留）
  · 只调 字体 / 圆角 / 描边 / 阴影 / 分割线 / 图标底 / 间距
规则（行级安全替换：仅完整匹配时生效，替换后立即校验文件完整性）：
  R1 白底卡片容器（background:#fff + border-radius）→ 8rpx 圆角升 12rpx + 轻阴影
  R2 统计数字 32rpx/500 → 34rpx/600
  R3 卡头（.ct/.octitle/.card-head/.gh/.dh）30rpx/600 → 34rpx/700
  R4 类型行图标（.type-icon/.type-ic/.ti）36rpx 裸图 → 48rpx + 浅灰圆角底
  R5 工具格图标（.op-icon/.op-ic）30rpx 保持尺寸 + 浅灰圆角底
  R6 管理项标题（.m-name/.manage-title/.mn/.gn）30rpx → 32rpx
  R7 管理卡（.m-item/.manage-item/.menu）白底 → 加轻阴影
  R8 大数字容器（.statis-lg-num/.big/.num）54rpx → 68rpx
  R9 大数字说明（.count-sub/.sub）24rpx 黑 → 26rpx 灰
"""
import os
import re
import io
import sys

SHADOW = '0 2rpx 12rpx rgba(0,0,0,.04)'
ICON_BG = '#f2f2f2'

HEAD_SEL = r'\.(ct|octitle|card-head|gh|dh|ctitle)\s*\{'
TYPE_ICON_SEL = r'\.(type-icon|type-ic|ti|tc|icon)\s*\{'
OP_ICON_SEL = r'\.(op-icon|op-ic|tool-icon|mic)\s*\{'
M_NAME_SEL = r'\.(m-name|manage-title|mn|gn|mtitle)\s*\{'
M_CARD_SEL = r'\.(m-item|manage-item|menu|menu-item)\s*\{'
BIG_SEL = r'\.(statis-lg-num|big|num)\s*\{'
SUB_SEL = r'\.(count-sub|sub|count-sub-num)\s*\{'
STAT_NUM_SEL = r'\.(statis-num|statis-data|tile-v|sv)\s*\{'


def r1_card_shadow(line):
    """白底卡片容器 → 轻阴影（圆角 8rpx 顺带升 12rpx）"""
    if 'background: #fff' not in line or 'border-radius' not in line:
        return line, False
    if 'box-shadow' in line:
        return line, False
    changed = False
    if 'border-radius: 8rpx' in line:
        line = line.replace('border-radius: 8rpx', 'border-radius: 12rpx')
        changed = True
    line = line.replace('}', ' box-shadow: ' + SHADOW + '; }')
    return line, True


def r1b_old_border(line):
    """旧的 1px 描边阴影 → 轻阴影（保留原有圆角不动）"""
    if 'box-shadow: 0 0 1px 1px #ededed' not in line:
        return line, False
    return line.replace('box-shadow: 0 0 1px 1px #ededed', 'box-shadow: ' + SHADOW), True


def r2_stat_num(line):
    """统计数字 32rpx/500 → 34rpx/600"""
    if not re.match(STAT_NUM_SEL, line.strip()):
        return line, False
    if 'font-size: 32rpx' not in line:
        return line, False
    line = line.replace('font-size: 32rpx', 'font-size: 34rpx')
    if 'font-weight: 500' in line:
        line = line.replace('font-weight: 500', 'font-weight: 600')
    return line, True


def r3_card_head(line):
    """卡头 30rpx/600 → 34rpx/700"""
    if not re.match(HEAD_SEL, line.strip()):
        return line, False
    if 'font-size: 30rpx' not in line:
        return line, False
    line = line.replace('font-size: 30rpx', 'font-size: 34rpx')
    if 'font-weight: 600' in line:
        line = line.replace('font-weight: 600', 'font-weight: 700')
    return line, True


def r4_type_icon(line):
    """类型行图标 → 48rpx + 浅灰圆角底"""
    if not re.match(TYPE_ICON_SEL, line.strip()):
        return line, False
    if 'background' in line or 'width: 36rpx' not in line:
        return line, False
    line = line.replace('width: 36rpx; height: 36rpx', 'width: 48rpx; height: 48rpx; padding: 8rpx')
    line = line.replace('flex: none', 'flex: none; border-radius: 8rpx; background: ' + ICON_BG + '; box-sizing: border-box')
    return line, True


def r5_op_icon(line):
    """工具格图标 → 尺寸不变 + 浅灰圆角底"""
    if not re.match(OP_ICON_SEL, line.strip()):
        return line, False
    if 'background' in line:
        return line, False
    line = line.replace('flex: none', 'flex: none; padding: 4rpx; border-radius: 6rpx; background: ' + ICON_BG + '; box-sizing: border-box')
    return line, True


def r6_m_name(line):
    """管理项标题 30rpx → 32rpx"""
    if not re.match(M_NAME_SEL, line.strip()):
        return line, False
    if 'font-size: 30rpx' not in line:
        return line, False
    return line.replace('font-size: 30rpx', 'font-size: 32rpx'), True


def r7_m_card(line):
    """管理卡 → 加轻阴影"""
    if not re.match(M_CARD_SEL, line.strip()):
        return line, False
    if 'background: #fff' not in line or 'box-shadow' in line:
        return line, False
    return line.replace('}', ' box-shadow: ' + SHADOW + '; }'), True


def r8_big(line):
    """大数字 54rpx → 68rpx"""
    if not re.match(BIG_SEL, line.strip()):
        return line, False
    if 'font-size: 54rpx' not in line:
        return line, False
    return line.replace('font-size: 54rpx', 'font-size: 68rpx'), True


def r9_sub(line):
    """大数字说明 24rpx 黑 → 26rpx 灰"""
    if not re.match(SUB_SEL, line.strip()):
        return line, False
    if 'font-size: 24rpx' not in line:
        return line, False
    line = line.replace('font-size: 24rpx', 'font-size: 26rpx')
    if 'color: #333' in line:
        line = line.replace('color: #333', 'color: #999')
    return line, True


RULES = [r1b_old_border, r1_card_shadow, r2_stat_num, r3_card_head, r4_type_icon, r5_op_icon,
         r6_m_name, r7_m_card, r8_big, r9_sub]


def process_file(path):
    with io.open(path, 'r', encoding='utf-8') as f:
        original = f.read()
    lines = original.split('\n')
    out = []
    count = 0
    for line in lines:
        for rule in RULES:
            line, changed = rule(line)
            if changed:
                count += 1
        out.append(line)
    if not count:
        return 0
    text = '\n'.join(out)
    # 完整性校验：行数不变 + 每行仍像 CSS（选择器 / @ / 注释 / 空 / 声明）
    assert len(out) == len(lines), path
    for ln in out:
        s = ln.strip()
        if not s:
            continue
        # 中文说明行（注释续行）不参与 CSS 语法校验
        if not s.isascii():
            continue
        ok = (s.startswith('.') or s.startswith('@') or s.startswith('/*')
               or s.startswith('}') or s.startswith('page')
               or ':' in s)
        assert ok, (path, ln)
    with io.open(path, 'w', encoding='utf-8', newline='') as f:
        f.write(text)
    return count


def main(roots):
    total_files = 0
    total_repl = 0
    report = []
    for root in roots:
        for dp, _, ns in os.walk(root):
            for n in sorted(ns):
                if not n.endswith('.wxss'):
                    continue
                path = os.path.join(dp, n)
                c = process_file(path)
                if c:
                    total_files += 1
                    total_repl += c
                    report.append('%s  (%d)' % (os.path.relpath(path, root), c))
    for r in report:
        print(r)
    print('---- files: %d  replacements: %d' % (total_files, total_repl))


if __name__ == '__main__':
    main(sys.argv[1:])
