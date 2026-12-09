---
title: "用 Hugo 搭博客的一些坑"
date: 2024-03-15
cover: /images/covers/cover2.webp
summary: "记录从选主题到上线过程中踩过的坑：extended 版本、menus 配置、主题目录大小写。"
description: "记录从选主题到上线过程中踩过的坑。"
tags: ["技术", "Hugo"]
categories: ["技术"]
---

## 版本

Hugo 一定要装 **extended** 版本，否则 SCSS 主题直接编译失败。

## 菜单

`config/_default/menus.zh-cn.toml` 里写 `[[main]]`，不要写 `[[menus.main]]`，否则会报
`unable to cast hmaps.Params to []interface{}`。
