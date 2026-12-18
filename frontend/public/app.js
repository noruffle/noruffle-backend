import { icon } from './icons.js'
import { topics, posts, descriptions } from './posts.js'

const $ = (selector) => document.querySelector(selector)
const dialog = $('dialog')
const frame = $('iframe')
const card = $('.card')
const desktop = matchMedia('(min-width: 761px)')
const sections = { home: 'Главная', topics: 'Темы', ideas: 'Идеи', saved: 'Сохранённое' }
const tabs = ['Для вас', 'Свежее', 'Популярное']
const labels = {
  like: 'Нравится',
  reply: 'Ответить',
  repost: 'Репост',
  share: 'Поделиться',
  save: 'Сохранить',
  more: 'Ещё',
}
const button = (action, title, id = 0, style = 'row') => {
  const name = style === 'icon close' ? 'Закрыть' : labels[action]
  const aria = name && style !== 'row' ? `aria-label="${name}"` : ''
  return `<button class="${style}" data-action="${action}" data-id="${id}" ${aria}>${title}</button>`
}
const escape = (text) =>
  String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const join = button('join', 'В лист ожидания' + icon('arrow'), 0, 'primary')

let prefs = {}
try {
  prefs = JSON.parse(localStorage.getItem('noruffle')) || {}
} catch {}
let active = 0,
  snapshot = {},
  ready = false,
  keyboard = false,
  toastTimer,
  failed = false
function persist() {
  try {
    localStorage.setItem('noruffle', JSON.stringify(prefs))
  } catch {
    toast('Изменения доступны до перезагрузки')
  }
}
function toast(text) {
  clearTimeout(toastTimer)
  $('#toast').textContent = text
  $('#toast').classList.add('show')
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2500)
}
function article(p) {
  const actions = Object.keys(labels)
    .slice(0, 5)
    .map((key) => {
      const count = { like: p.likes, reply: p.replies, repost: p.reposts }[key] ?? ''
      const style =
        { like: p.liked && 'liked', save: p.saved && 'saved', repost: p.reposted && 'reposted' }[key] ||
        ''
      return button(key, icon(key) + count, p.id, style)
    })
    .join('')
  return `<article><img class="avatar" alt="" src="/assets/${p.avatar}"><div class="content">
    <div class="byline"><strong>${p.author}</strong>${p.verified ? icon('verified') : ''}<time>${p.time}</time>${button('more', icon('more'), p.id, '')}</div>
    <p class="post">${p.text}</p>
    ${!p.photos.length ? '' : '<div class="pics">' + p.photos.map((f, i) => button('photo', `<img alt="${descriptions[f]}" src="/assets/${f}">`, p.id * 10 + i, '')).join('') + '</div>'}
    <div class="actions">${actions}</div></div></article>`
}
function render() {
  let [route, filter] = location.hash.slice(1).split('/')
  if (route === 'post' && (!filter || !posts[Number(filter)])) route = 'home'
  const section = Object.hasOwn(sections, route) ? route : 'home'
  const dark = !!prefs.dark
  document.documentElement.classList.toggle('dark', dark)
  $('.theme').innerHTML = icon(dark ? 'sun' : 'moon')
  $('.theme').setAttribute('aria-label', dark ? 'Светлая тема' : 'Тёмная тема')
  $('.section span').textContent = sections[section]
  document.querySelectorAll('nav a').forEach((el) => {
    if (el.hash === '#' + section) el.setAttribute('aria-current', 'page')
    else el.removeAttribute('aria-current')
  })
  $('.hero').hidden = section !== 'home'
  $('#intro').hidden = section === 'home'
  let list = posts.map((p) => {
    const { liked = false, saved = false, reposted = false, comments = [] } = prefs[p.id] || {}
    return {
      ...p,
      liked,
      saved,
      reposted,
      likes: p.likes + Number(liked),
      reposts: p.reposts + Number(reposted),
      replies: p.comments.length + comments.length,
    }
  })
  let intro = ''
  if (section === 'topics') {
    const selected = Object.hasOwn(topics, filter) ? filter : ''
    intro =
      '<div class="chips">' +
      Object.entries({ '': 'Все', ...topics })
        .map(
          ([key, title]) =>
            `<a href="#topics/${key}" class="${selected === key ? 'selected' : ''}">${title}</a>`,
        )
        .join('') +
      '</div>'
    if (selected) list = list.filter((p) => p.topic === selected)
  } else if (section === 'ideas') {
    intro = '<p>Вопросы и небольшие эксперименты сообщества</p>'
    list = list.filter((p) => p.idea)
  } else if (section === 'saved') {
    intro = '<p>Закладки и репосты хранятся в этом браузере.</p>'
    list = list.filter((p) => p.saved || p.reposted)
  } else if (route === 'post' && posts[Number(filter)]) {
    $('.hero').hidden = true
    $('#intro').hidden = false
    list = list.filter((p) => p.id === Number(filter))
    intro = '<a href="#home">← Вернуться в ленту</a>'
  }
  $('#intro').innerHTML = route === 'post' ? intro : '<h2>' + sections[section] + '</h2>' + intro
  if (active === 1) list.sort((a, b) => minutes(a) - minutes(b))
  if (active === 2) list.sort((a, b) => b.likes - a.likes)
  const showTabs = route !== 'post' && section !== 'saved'
  snapshot = { posts: list, tabs: showTabs ? tabs : [], active, dark }
  const top = showTabs
    ? '<div class="tabs">' +
      tabs.map((name, i) => button('tab', name, i, active === i ? 'active' : '')).join('') +
      '</div>'
    : ''
  $('#fallback').innerHTML = list.length
    ? top + list.map(article).join('')
    : '<div class="empty">Здесь пока пусто. Нажмите на закладку под публикацией, чтобы сохранить её.</div>'
  if (!ready || !list.length || keyboard) card.classList.remove('gpu')
  if (!card.classList.contains('gpu'))
    frame.style.height = Math.max(150, $('#fallback').offsetHeight) + 'px'
  if (!failed && !keyboard) frame.contentWindow?.update?.()
}
const minutes = (p) => parseInt(p.time) * (p.time.endsWith('ч') ? 60 : 1)
function modal(title, content, photo = false) {
  dialog.className = photo ? 'photo' : ''
  dialog.innerHTML =
    button('close', icon('close'), 0, 'icon close') +
    `<h2 id="heading" ${photo ? 'hidden' : ''}>${title}</h2>` +
    content
  if (!dialog.open) dialog.showModal()
  dialog.querySelector('input, textarea')?.focus()
}
function thread(p) {
  const comments = [...p.comments, ...(prefs[p.id]?.comments || []).map((text) => ['Вы', text])]
  modal(
    p.author,
    `<p>${p.text}</p>` +
      comments
        .map(([author, text]) => `<div class="reply"><strong>${author}</strong>${escape(text)}</div>`)
        .join('') +
      `<form><textarea rows="2" placeholder="Ваш ответ" aria-label="Ваш ответ" required maxlength="500"></textarea>
    <small>Демо-режим. Ответ увидите только вы в этом браузере.</small><button class="primary">Ответить</button></form>`,
  )
  dialog.querySelector('form').onsubmit = (event) => {
    event.preventDefault()
    const value = $('textarea').value.trim()
    if (!value) {
      $('textarea').focus()
      return
    }
    const own = (prefs[p.id] ??= {})
    ;(own.comments ??= []).push(value)
    persist()
    render()
    thread(p)
    $('textarea').scrollIntoView({ block: 'nearest' })
  }
}
function signup() {
  modal(
    'Лист ожидания',
    `<p>Оставьте почту, чтобы узнать о запуске noruffle.io.</p>
    <form><input type="email" placeholder="Ваша почта" aria-label="Ваша почта" autocomplete="email" maxlength="254" required>
    <div role="alert" class="error"></div><button class="primary">Присоединиться ${icon('arrow')}</button></form>
    <small>Используем адрес только для приглашения. <button data-action="privacy">Конфиденциальность</button></small>`,
  )
  dialog.querySelector('form').onsubmit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const submit = form.querySelector('button')
    submit.disabled = true
    try {
      const result = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.querySelector('input').value.trim() }),
      })
      if (!result.ok) throw new Error(result.status)
      if (form.isConnected)
        modal(
          'Вы в списке!',
          '<p>Заявка на ранний доступ к noruffle.io сохранена.</p>' +
            button('close', 'Готово', 0, 'primary'),
        )
    } catch (e) {
      form.querySelector('.error').textContent =
        e.message === '422' ? 'Проверьте адрес почты' : 'Не удалось сохранить адрес. Попробуйте ещё раз.'
    } finally {
      submit.disabled = false
    }
  }
}
async function act(key, id = 0) {
  const p = posts[id]
  switch (key) {
    case 'sections':
      return modal(
        'Разделы',
        [...$('nav').children]
          .map((a) => `<a class="row" href="${a.hash}">${a.innerHTML}${a.ariaLabel}</a>`)
          .join(''),
      )
    case 'theme':
      prefs.dark = !prefs.dark
      break
    case 'tab':
      active = id
      break
    case 'about':
      return modal(
        'О noruffle',
        `<p>Социальная сеть для коротких историй и разговоров по интересам. Читайте ленту по времени, выбирайте темы и сохраняйте то, к чему хочется вернуться.</p><p>Сейчас здесь примеры публикаций. Лайки, ответы, репосты и закладки видны только вам на этом устройстве.</p>${join}`,
      )
    case 'privacy':
      return modal(
        'Конфиденциальность',
        '<p>Адрес из заявки хранится на сервере для приглашения в noruffle. Чтобы удалить адрес, свяжитесь с <a href="https://github.com/noruffle" target="_blank" rel="noopener">владельцем проекта на GitHub</a>.</p><p>Тема оформления и действия в демоленте хранятся локально. Очистите данные сайта в браузере, чтобы удалить их.</p>' +
          join,
      )
    case 'join':
      return signup()
    case 'close':
      return dialog.close()
    case 'reply':
      return thread(p)
    case 'photo': {
      const file = posts[Math.floor(id / 10)].photos[id % 10]
      return modal(descriptions[file], `<img src="/assets/${file}" alt="${descriptions[file]}">`, true)
    }
    case 'more':
      return modal(
        p.author,
        `<a class="row" href="#topics/${p.topic}">${icon('tags')}${topics[p.topic]}</a>` +
          button('save', icon('save') + (prefs[id]?.saved ? 'Убрать закладку' : 'Сохранить'), id) +
          button('share', icon('share') + 'Скопировать ссылку', id),
      )
    case 'share': {
      dialog.close()
      const link = new URL('#post/' + id, location.href).href
      try {
        await navigator.clipboard.writeText(link)
        toast('Ссылка скопирована')
      } catch {
        modal('Ссылка на публикацию', '<input readonly aria-label="Ссылка">')
        $('dialog input').value = link
        $('dialog input').select()
      }
      return
    }
    case 'save':
    case 'repost':
    case 'like': {
      dialog.close()
      const field = { save: 'saved', like: 'liked', repost: 'reposted' }[key]
      const own = (prefs[id] ??= {})
      own[field] = !own[field]
      if (key === 'save') toast(own.saved ? 'Добавлено в закладки' : 'Закладка удалена')
      if (key === 'repost')
        toast(own.reposted ? 'Репост в «Сохранённом» · Видно только вам' : 'Репост отменён')
      break
    }
  }
  persist()
  render()
}

document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]')
  if (target) act(target.dataset.action, Number(target.dataset.id) || 0)
  const link = event.target.closest('a')
  if (link) {
    dialog.close()
    if (link.hash && link.hash === location.hash) scrollTo(0, 0)
  }
  if (event.target === dialog && !event.target.closest('button')) {
    const r = dialog.getBoundingClientRect()
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close()
  }
})
addEventListener('hashchange', () => {
  active = 0
  render()
  scrollTo(0, 0)
})
addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    keyboard = true
    card.classList.remove('gpu')
  }
})
window.noruffle = {
  act,
  snapshot: () => JSON.stringify(snapshot),
  ready(height) {
    if (!desktop.matches || failed || keyboard || !snapshot.posts.length || height < 50) return
    ready = true
    frame.style.height = height + 'px'
    card.classList.add('gpu')
  },
  suspend() {
    card.classList.remove('gpu')
  },
  fallback() {
    failed = true
    ready = false
    card.classList.remove('gpu')
  },
}
render()
// Keep native scrolling on small touch screens and avoid the WASM download there.
function syncRenderer() {
  if (!desktop.matches) {
    card.classList.remove('gpu')
    return
  }
  if (keyboard || failed || !('WebAssembly' in window)) return
  if (!frame.hasAttribute('src')) frame.src = '/feed.html'
  else frame.contentWindow?.update?.()
}
desktop.addEventListener('change', syncRenderer)
syncRenderer()
