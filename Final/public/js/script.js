const themeButton = document.querySelector('#themeButton');
let theme = localStorage.getItem('umaTheme') || 'light';
document.documentElement.setAttribute('data-bs-theme', theme);

function showTheme() {
    themeButton.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
}

showTheme();
themeButton.addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('umaTheme', theme);
    showTheme();
});

function usePlaceholder(image) {
    if (image.getAttribute('src') !== '/images/placeholder.svg') {
        image.src = '/images/placeholder.svg';
    }
}

for (let image of document.querySelectorAll('.character-image, .character-full')) {
    image.addEventListener('error', () => usePlaceholder(image));
    // Also catch images that failed before this script started.
    if (image.complete && image.naturalWidth === 0) {
        usePlaceholder(image);
    }
}

const charactersContainer = document.querySelector('#characters');
let characters = [];
let currentPage = 1;
const pageSize = 10;

function showCharacters() {
    let search = document.querySelector('#search').value.toLowerCase();
    let sort = document.querySelector('#sort').value;
    let japanese = document.querySelector('#japaneseNames').checked;
    let filtered = [];

    for (let item of characters) {
        let name = (item.name_en || '').toLowerCase();
        let japaneseName = item.name_jp || '';
        if (name.includes(search) || japaneseName.includes(search)) {
            filtered.push(item);
        }
    }

    if (sort === 'az') {
        filtered.sort((a, b) => a.name_en.localeCompare(b.name_en));
    } else if (sort === 'za') {
        filtered.sort((a, b) => b.name_en.localeCompare(a.name_en));
    } else if (sort === 'id') {
        filtered.sort((a, b) => a.id - b.id);
    }

    // Keep the page number in range when the search returns fewer characters.
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    currentPage = Math.min(currentPage, totalPages);
    const start = (currentPage - 1) * pageSize;
    charactersContainer.innerHTML = '';

    for (let i = start; i < start + pageSize && i < filtered.length; i++) {
        let item = filtered[i];
        let column = document.createElement('article');
        column.className = 'col';
        let link = document.createElement('a');
        link.className = 'character-card text-center';
        link.href = '/character/' + item.id;
        let img = document.createElement('img');
        img.className = 'character-image mb-2';
        img.addEventListener('error', () => usePlaceholder(img));
        img.src = item.thumb_img || '/images/placeholder.svg';
        img.alt = item.name_en;
        let name = document.createElement('p');
        name.className = 'mb-0';
        name.textContent = japanese && item.name_jp ? item.name_jp : item.name_en;
        link.append(img, name);
        column.append(link);
        charactersContainer.append(column);
    }

    document.querySelector('#message').textContent = filtered.length + ' characters found';
    document.querySelector('#pageNumber').textContent = 'Page ' + currentPage + ' of ' + totalPages;
    document.querySelector('#previous').disabled = currentPage === 1;
    document.querySelector('#next').disabled = currentPage === totalPages;
}

async function setupHome() {
    let search = document.querySelector('#search');
    let sort = document.querySelector('#sort');
    sort.value = localStorage.getItem('umaSort') || 'az';
    document.querySelector('#filterForm').addEventListener('submit', event => event.preventDefault());
    search.addEventListener('input', () => {
        currentPage = 1;
        showCharacters();
    });
    sort.addEventListener('change', () => {
        localStorage.setItem('umaSort', sort.value);
        currentPage = 1;
        showCharacters();
    });
    document.querySelector('#japaneseNames').addEventListener('change', showCharacters);
    document.querySelector('#previous').addEventListener('click', () => {
        currentPage--;
        showCharacters();
    });
    document.querySelector('#next').addEventListener('click', () => {
        currentPage++;
        showCharacters();
    });

    try {
        // Load the list once so search and sorting don't need more requests.
        // Like the class example, get JSON from our server before updating the page.
        const response = await fetch('/api/characters');
        if (!response.ok) {
            throw new Error('API failed');
        }
        characters = await response.json();
        showCharacters();
    } catch {
        document.querySelector('#message').textContent = 'Characters could not be loaded.';
    }
}

if (charactersContainer) {
    setupHome();
}