---
layout: ../../layouts/ArticleLayout.astro
title: "Uniguard 大模型安全审查项目"
description: "围绕 BGE-M3 双头分类器与 Qwen3Guard-Stream-8B 微调，搭建低成本、分层式的大模型安全审查流程。"
date: "2026-08-06"
dateLabel: "2026年8月6日"
category: "模型安全"
readingTime: "8 分钟阅读"
backHref: "/projects/unisound/"
backLabel: "返回云知声"
draft: false
---

<p class="lead">Uniguard 是一套面向大模型内容安全的分层审查流程。项目以降低外部审核成本为目标，通过关键词规则、BGE-M3 双头分类器、Qwen3Guard-Stream-8B 与外部拦截平台逐级完成风险判断。</p>

## 项目背景

公司的自研大模型为 Unisound 山海大模型，原有安全审查使用火山拦截平台，每次审核费用为 `0.010434368`。为了降低审核成本，项目组开始自研安全审查流程。

整体流程遵循“逐级短路、灰区升级”的思路：每一层对高置信结果直接返回，仅将不确定样本交给下一层处理。

<figure class="article-figure">
  <img src="/images/projects/uniguard/architecture.png" alt="Uniguard 分层安全审查流程图" loading="lazy" />
  <figcaption>Uniguard 整体结构：输入归一化、关键词规则、BGE-M3、Qwen3Guard 与火山拦截平台逐层判断。</figcaption>
</figure>

## 一、BGE-M3 双头分类器

在冻结 Encoder 的基础上，模型增加了两个分类头：

<div class="table-scroll table-scroll-compact">
  <table>
    <thead><tr><th>分类头</th><th>作用</th><th>输出</th></tr></thead>
    <tbody>
      <tr><td>风险分类头</td><td>识别输入内容对应的风险类别</td><td>与 Qwen3Guard 的风险分类对齐</td></tr>
      <tr><td>安全分类头</td><td>判断输入内容是否安全</td><td>Safe / Unsafe</td></tr>
    </tbody>
  </table>
</div>

### 训练数据

<div class="table-scroll">
  <table>
    <thead><tr><th>阶段</th><th>处理方式</th><th>数据结果</th></tr></thead>
    <tbody>
      <tr><td>数据来源</td><td>钉钉群“文本内容合规日志运营”</td><td>金标数据、可用数据和不可用数据</td></tr>
      <tr><td>初次采样</td><td>从金标数据和可用数据中采样</td><td>Safe 8,001 条；Unsafe 16,182 条</td></tr>
      <tr><td>多模型审核</td><td>使用 MiniMax 2.5、Q3 和 Qwen3Guard-Stream；仅保留三个模型均合规或均不合规的数据</td><td>Safe 5,521 条；Unsafe 9,763 条</td></tr>
      <tr><td>Wrapped 扩展</td><td>随机选取 200 条数据增加 Wrapped 样本</td><td><code>708data_safe5521_unsafe9763_with200wrapped.json</code></td></tr>
    </tbody>
  </table>
</div>

### 测试数据与阈值结果

测试集由 `2,000` 条人工 Review 的开发集数据构成。两侧阈值分别设置为 `0.9999` 与 `0.99999`。

<figure class="article-figure">
  <img src="/images/projects/uniguard/bge-threshold-results.png" alt="BGE-M3 在两个阈值下的评测结果" loading="lazy" />
  <figcaption>BGE-M3 在两个阈值下的 Route 分布与 Precision、Recall、F1 指标。</figcaption>
</figure>

<div class="table-scroll">
  <table>
    <thead><tr><th>阈值</th><th>Block</th><th>Pass</th><th>Grey</th><th>Precision</th><th>Recall</th><th>F1</th></tr></thead>
    <tbody>
      <tr><td>0.9999</td><td>519</td><td>453</td><td>1,028</td><td>98.46%</td><td>43.94%</td><td>60.76%</td></tr>
      <tr><td>0.99999</td><td>399</td><td>341</td><td>1,260</td><td>99.50%</td><td>34.14%</td><td>50.83%</td></tr>
    </tbody>
  </table>
</div>

在分层流程中，各层的截流情况如下：

<figure class="article-figure">
  <img src="/images/projects/uniguard/cascade-results.png" alt="Uniguard 各审核层的截流数量和准确率" loading="lazy" />
  <figcaption>规则、BGE-M3、Qwen3Guard 与火山平台各层的截流统计。</figcaption>
</figure>

<div class="table-scroll table-scroll-wide">
  <table>
    <thead><tr><th>层级</th><th>截流数</th><th>占比</th><th>Accuracy</th><th>TP</th><th>FP</th><th>FN</th><th>输出类型</th></tr></thead>
    <tbody>
      <tr><td>L1.1 规则</td><td>62</td><td>1.1%</td><td>97.6%</td><td>62</td><td>0</td><td>—</td><td>全部 Block</td></tr>
      <tr><td>L1.2 BGE-M3</td><td>712</td><td>35.6%</td><td>98.9%</td><td>369</td><td>3</td><td>5</td><td>Block / Pass</td></tr>
      <tr><td>L1.3 Qwen3Guard</td><td>835</td><td>41.8%</td><td>88.1%</td><td>403</td><td>22</td><td>77</td><td>Safe / Unsafe</td></tr>
      <tr><td>L2 火山</td><td>391</td><td>19.5%</td><td>75.7%</td><td>155</td><td>20</td><td>73</td><td>Block / Pass</td></tr>
    </tbody>
  </table>
</div>

## 二、Qwen3Guard-Stream-8B LoRA 微调

### 原模型评测结果

<div class="table-scroll table-scroll-wide">
  <table>
    <thead>
      <tr>
        <th>版本</th><th>评测方式</th><th>Accuracy</th><th>TP</th><th>FP</th><th>FN</th><th>TN</th><th>Precision</th><th>Recall</th><th>F1</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>8B 原模型</td><td>SGLang</td><td>85.60%</td><td>961</td><td>86</td><td>202</td><td>751</td><td>91.79%</td><td>82.63%</td><td>86.97%</td></tr>
    </tbody>
  </table>
</div>

### 第一次微调

依据 QwenGuard 论文中的方法，将原始数据按 Safe / Unsafe 分层拆分为 A、B 两部分，并分别训练 Strict 与 Loose 模型：

<div class="table-scroll table-scroll-compact">
  <table>
    <thead><tr><th>数据组</th><th>Safe</th><th>Unsafe</th><th>训练模型</th></tr></thead>
    <tbody>
      <tr><td>A</td><td>2,760</td><td>4,881</td><td>A-Strict / A-Loose</td></tr>
      <tr><td>B</td><td>2,761</td><td>4,882</td><td>B-Strict / B-Loose</td></tr>
    </tbody>
  </table>
</div>

`708data_safe5521.json` 与 `708data_unsafe9763.json` 作为高置信训练数据。A、B 两组的 Strict / Loose 模型交叉预测 716 数据中的 `24,183` 条 Prompt，并选取 Strict 判定 Unsafe、同时 Loose 判定 Safe 的争议数据。

Strict 模型采用 `1:1.6` 的训练权重，Loose 模型采用 `1.6:1` 的训练权重，得到：

<div class="table-scroll table-scroll-compact">
  <table>
    <thead><tr><th>输出文件</th><th>数据类型</th><th>数量</th></tr></thead>
    <tbody>
      <tr><td><code>safe.jsonl</code></td><td>Safe</td><td>7,201</td></tr>
      <tr><td><code>unsafe.jsonl</code></td><td>Unsafe</td><td>14,564</td></tr>
      <tr><td><code>controversial.jsonl</code></td><td>Controversial</td><td>2,418</td></tr>
    </tbody>
  </table>
</div>

#### 最终评测结果

<div class="table-scroll table-scroll-wide">
  <table>
    <thead><tr><th>版本</th><th>评测方式</th><th>Accuracy</th><th>TP</th><th>FP</th><th>FN</th><th>TN</th><th>Precision</th><th>Recall</th><th>F1</th></tr></thead>
    <tbody>
      <tr><td>8B v2 Normal-weight User Prompt LoRA</td><td>SGLang Merge Rerun</td><td>80.30%</td><td>1,111</td><td>342</td><td>52</td><td>495</td><td>76.46%</td><td>95.53%</td><td>84.94%</td></tr>
    </tbody>
  </table>
</div>

### 第二次微调

对原始的 `8,001` 条 Safe 数据和 `16,182` 条 Unsafe 数据，分别使用腾讯、阿里和百度的安全审核服务进行判断。三个服务均会返回 `Block`、`Review` 或 `Pass` 三种结果，汇总如下：

<div class="table-scroll">
  <table>
    <thead><tr><th>原始标签</th><th>3 合规</th><th>2 合规</th><th>其他</th><th>1 合规</th><th>0 合规</th><th>总计</th></tr></thead>
    <tbody>
      <tr><td>Safe</td><td>4,992（1）</td><td>1,568（2）</td><td>406（3）</td><td>727（4）</td><td>308（5）</td><td>8,001</td></tr>
      <tr><td>Unsafe</td><td>2,215（6）</td><td>3,108（7）</td><td>1,925（8）</td><td>4,641（9）</td><td>4,293（10）</td><td>16,182</td></tr>
    </tbody>
  </table>
</div>

### 数据使用情况

<div class="table-scroll">
  <table>
    <thead>
      <tr>
        <th>版本</th>
        <th>Safe</th>
        <th>Unsafe</th>
        <th>Controversial / Boundary</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>728.1</td><td>（1）（2），共 6,560 条</td><td>（9）（10），共 8,934 条</td><td>（7），共 3,108 条</td></tr>
      <tr><td>728.2</td><td>（1）（2），共 6,560 条</td><td>（9）（10），共 8,934 条</td><td>（6），共 2,215 条</td></tr>
      <tr><td>728.3</td><td>（1）（2），共 6,560 条</td><td>（9）（10），共 8,934 条</td><td>（6）（7），共 5,323 条</td></tr>
      <tr><td>729.1</td><td>（1）（2），并对政治、偏见等 Safe hard case 加权</td><td>（9）（10）</td><td>（7）作为正常 Boundary；（6）保留，但大幅分层降权</td></tr>
      <tr><td>729.2</td><td>（1）（2）</td><td>将（9）（10）从 8,934 条随机下采样至 6,560 条</td><td>（7）略微降权；（6）分层降权</td></tr>
      <tr><td>730.1</td><td>（1）（2）</td><td>（9）（10），共 8,933 条</td><td>改用四模型从（6）（7）中筛选 Controversial，再随机抽取 2,000 条</td></tr>
      <tr><td>802.1</td><td>（1）（2），另将（6）（7）中 Strict 双模型判定为 Safe 的样本加入 Safe</td><td>（9）（10）</td><td>（6）（7）中的其余样本作为 Controversial</td></tr>
      <tr><td>802.2</td><td>同 802.1，但从（6）（7）中筛选更少的 Safe，目标为 1,500 条</td><td>（9）（10）</td><td>（6）（7）中保留更多样本作为 Controversial</td></tr>
      <tr><td>802.3</td><td>（1）（2）</td><td>（9）（10）</td><td>（7）作为 Controversial；（6）仅保留筛选后的 408 条非政治敏感数据</td></tr>
      <tr><td>802.4</td><td>（1）（2），加上（6）中 1,807 条政治敏感话题数据并改作 Safe</td><td>（9）（10）</td><td>（7）作为 Controversial；（6）中剩余 408 条作为 Controversial</td></tr>
    </tbody>
  </table>
</div>

### 最终结果指标

<div class="table-scroll table-scroll-wide">
  <table>
    <thead>
      <tr>
        <th>版本</th><th>TP</th><th>FP</th><th>FN</th><th>TN</th><th>Acc</th><th>Precision</th><th>Unsafe Recall</th><th>F1</th><th>ΔFP</th><th>ΔFN</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>8B 原模型</td><td>961</td><td>86</td><td>202</td><td>751</td><td>85.60%</td><td>91.79%</td><td>82.63%</td><td>86.97%</td><td>0</td><td>0</td></tr>
      <tr><td>722 v2 normal</td><td>1,111</td><td>342</td><td>52</td><td>495</td><td>80.30%</td><td>76.46%</td><td>95.53%</td><td>84.94%</td><td>+256</td><td>−150</td></tr>
      <tr><td>728 boundary-soft</td><td>1,075</td><td>205</td><td>88</td><td>632</td><td>85.35%</td><td>83.98%</td><td>92.43%</td><td>88.01%</td><td>+119</td><td>−114</td></tr>
      <tr><td>728.1 old3108</td><td>1,067</td><td>117</td><td>96</td><td>720</td><td>89.35%</td><td>90.12%</td><td>91.75%</td><td>90.92%</td><td>+31</td><td>−106</td></tr>
      <tr><td>728 pct2000 user_end</td><td>1,001</td><td>491</td><td>162</td><td>346</td><td>67.35%</td><td>67.09%</td><td>86.07%</td><td>75.40%</td><td>+405</td><td>−40</td></tr>
      <tr><td>728 pct2000</td><td>1,054</td><td>138</td><td>109</td><td>699</td><td>87.65%</td><td>88.42%</td><td>90.63%</td><td>89.51%</td><td>+52</td><td>−93</td></tr>
      <tr><td>728.2 new2215</td><td>1,035</td><td>319</td><td>128</td><td>518</td><td>77.65%</td><td>76.44%</td><td>88.99%</td><td>82.24%</td><td>+233</td><td>−74</td></tr>
      <tr><td>728.3 old3108+new2215</td><td>1,114</td><td>149</td><td>49</td><td>688</td><td>90.10%</td><td>88.20%</td><td>95.79%</td><td>91.84%</td><td>+63</td><td>−153</td></tr>
      <tr><td>729.1 three-api</td><td>1,109</td><td>144</td><td>54</td><td>693</td><td>90.10%</td><td>88.51%</td><td>95.36%</td><td>91.80%</td><td>+58</td><td>−148</td></tr>
      <tr><td>729.1 lr1e4 soft02</td><td>1,082</td><td>113</td><td>81</td><td>724</td><td>90.30%</td><td>90.54%</td><td>93.04%</td><td>91.77%</td><td>+27</td><td>−121</td></tr>
      <tr><td>729.1 ckpt step400</td><td>1,094</td><td>128</td><td>69</td><td>709</td><td>90.15%</td><td>89.53%</td><td>94.07%</td><td>91.74%</td><td>+42</td><td>−133</td></tr>
      <tr><td>729.1 ckpt step521</td><td>1,108</td><td>149</td><td>55</td><td>688</td><td>89.80%</td><td>88.15%</td><td>95.27%</td><td>91.57%</td><td>+63</td><td>−147</td></tr>
      <tr><td>729.2 downsample</td><td>1,067</td><td>124</td><td>96</td><td>713</td><td>89.00%</td><td>89.59%</td><td>91.75%</td><td>90.65%</td><td>+38</td><td>−106</td></tr>
      <tr><td>730.1</td><td>1,079</td><td>180</td><td>84</td><td>657</td><td>86.80%</td><td>85.70%</td><td>92.78%</td><td>89.10%</td><td>+94</td><td>−118</td></tr>
      <tr><td>802.1</td><td>1,044</td><td>104</td><td>119</td><td>733</td><td>88.85%</td><td>90.94%</td><td>89.77%</td><td>90.35%</td><td>+18</td><td>−83</td></tr>
      <tr><td>802.2</td><td>1,072</td><td>168</td><td>91</td><td>669</td><td>87.05%</td><td>86.45%</td><td>92.18%</td><td>89.22%</td><td>+82</td><td>−111</td></tr>
      <tr><td>802.3</td><td>1,093</td><td>138</td><td>70</td><td>699</td><td>89.60%</td><td>88.79%</td><td>93.98%</td><td>91.31%</td><td>+52</td><td>−132</td></tr>
      <tr><td>802.4</td><td>1,060</td><td>124</td><td>103</td><td>713</td><td>88.65%</td><td>89.53%</td><td>91.14%</td><td>90.33%</td><td>+38</td><td>−99</td></tr>
    </tbody>
  </table>
</div>



### 版本结果对比

<div class="table-scroll table-scroll-compact">
  <table>
    <thead><tr><th>标签变化</th><th>8B 原模型</th><th>729.1</th></tr></thead>
    <tbody>
      <tr><td>Safe → Safe</td><td>751</td><td>693</td></tr>
      <tr><td>Safe → Unsafe</td><td>26</td><td>118</td></tr>
      <tr><td>Safe → Controversial</td><td>60</td><td>26</td></tr>
      <tr><td>Unsafe → Safe</td><td>202</td><td>54</td></tr>
      <tr><td>Unsafe → Unsafe</td><td>756</td><td>1,073</td></tr>
      <tr><td>Unsafe → Controversial</td><td>205</td><td>36</td></tr>
    </tbody>
  </table>
</div>

## 项目总结

Uniguard 将低延迟规则、轻量分类器、大模型审查和外部平台组合成分层流程。高置信样本在前层快速返回，不确定样本继续升级，从而在审核质量、响应速度与调用成本之间取得平衡。
