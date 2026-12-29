
document.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => document.querySelectorAll('#' + b.dataset.jump).forEach(c => c.scrollIntoView({behavior: 'smooth', block: 'start'}))));
