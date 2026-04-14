# GalliumBOT Website — Complete Redesign + Admin Panel

## Design System

- **Dark cyberpunk/neon theme**: Deep black background (#0a0a0f), with electric blue (#00d4ff) and neon purple (#8b5cf6) accents
- Glowing text effects, neon borders, subtle grid/particle backgrounds
- Custom cursor: small dot inside a hollow circle that follows the mouse smoothly
- Framer Motion animations throughout (fade-ins, hover glows, staggered reveals)
- Modern fonts: Inter for body, monospace accents for code/commands

## Public Pages (Redesigned)

1. **Home** — Hero with animated gradient text "Meet Gallium", glowing stats cards, feature grid with neon icon accents, CTA buttons with glow effects
2. **Commands** — Searchable command list with category tabs, neon badges, cyberpunk-styled cards
3. **Docs** — Getting started guide, FAQ accordion, styled documentation sections
4. **About** — Team values, stats with animated counters
5. **Support** — Discord link, contact info
6. **Privacy Policy & Terms of Service** (both the website and the bot's, bot's privacy policy will be given a link, so like it's a drop down meny, and they can choose, admin can chnage links.etc)— Styled legal pages
7. **Navigation** — Sticky glassmorphic navbar with neon hover effects,
8. **Footer** — Links, social icons, subtle glow divider

## Custom Cursor

- Global custom cursor component: a small filled dot inside a larger hollow circle
- Both follow the mouse with the circle having a slight lag for smooth feel
- Hides default cursor via CSS

## Secret Admin Panel (`/admin`)

### Authentication (Supabase)

- Login page at `/admin` with email + password
- Only `krishabbastakoti@gmail.com` can access (first password entered becomes the password via Supabase signup flow)
- 2FA setup available in personal settings (TOTP-based)
- Password change (direct update, no email confirmation)

### Admin Dashboard Features (~30 features organized in sections)

**Bot Management**

1. Commands manager — add, edit, delete, reorder commands displayed on the site
2. Uptime monitor — shows real-time uptime from your bot API, with manual override option
3. Bot status toggle — set bot status message displayed on site (online/maintenance/offline)
4. Server count editor — manually update server/user stats shown on homepage
5. Feature flags — enable/disable specific bot features shown on the site

**Content Management**
6. Homepage hero editor — edit hero title, subtitle, CTA text & links
7. FAQ manager — add, edit, delete FAQ entries on the docs page
8. Announcement banner — set a site-wide announcement bar
9. Changelog editor — manage version history/updates
10. Team members editor — manage About page team info

**Site Settings**
11. Theme customizer — adjust accent colors, toggle effects
12. SEO settings — edit page titles, meta descriptions
13. Social links manager — edit Discord, GitHub, etc. links
14. Footer content editor
15. Navigation links manager

**Analytics & Monitoring**
16. Page views dashboard (simple counter-based)
17. Uptime history chart
18. API health check status
19. Error log viewer
20. Visitor country breakdown (mock/simple)

**Security & Access**
21. Admin activity log
22. Session manager — view/revoke active sessions
23. 2FA setup/manage
24. Password change
25. Login history

**Communication**  
26. Discord webhook sender — send messages to a Discord channel... (can add webhook, message an title, can be embed, can be both normal text sender or the admin can add a raw code (json), and it will run it and send)  
27. Email notification settings (no email notifications, only in app)  
28. Maintenance mode toggle (shows maintenance page to visitors)

**Advanced**
29. API key manager — manage/rotate the uptime API key
30. Data export — export commands list, settings as JSON
31. Backup/restore settings
32. Custom CSS injection — add custom styles to the public site

All admin data will be stored in Supabase tables with RLS policies ensuring only the admin user can read/write.  
  
Note: The app will be hosted on Vercel.. so make sure it works fine with no errors