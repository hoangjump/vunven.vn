# Design Document: Airbnb UI Redesign

## Overview

Làm lại toàn bộ design system của frontend Vun Vén (Next.js 14, App Router, Tailwind CSS, shadcn/ui) theo phong cách Airbnb dựa trên design tokens đã phân tích trong `DESIGN.md`. Thay thế hệ màu warm-orange (`#f47b20`) và cream background (`#faf9f6`) bằng Rausch red (`#ff385c`) trên nền canvas trắng thuần (`#ffffff`), đổi font từ Google Sans sang Inter, và chuẩn hóa border-radius / shadow theo Airbnb token system.

Scope chỉ bao gồm design system layer — colors, typography, spacing, border-radius, shadows, và component-level visual tokens. Không thay đổi business logic, API calls, routing, Vietnamese text, hay bất kỳ functionality nào (auth, cashback, hạt gạo system).
