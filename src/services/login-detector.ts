// Login Detection for OJ Platforms

export interface LoginStatus {
  platform: string
  isLoggedIn: boolean
  username?: string
  avatar?: string
}

/**
 * Inject content script to detect login status
 * This will be executed in the webview context
 */
export function getLoginDetectionScript(platform: string): string {
  const scripts: Record<string, string> = {
    codeforces: `
      (function() {
        console.log('[Meow Browser] Codeforces login detector initialized');

        function detectLogin() {
          // Method 1: Check header user link
          const userLink = document.querySelector('.header a[href^="/profile/"]');
          if (userLink) {
            const username = userLink.textContent.trim();
            const profileUrl = userLink.getAttribute('href');
            const usernameFromUrl = profileUrl ? profileUrl.split('/').pop() : username;

            console.log('[Meow Browser] Detected logged in user:', usernameFromUrl);

            return {
              platform: 'codeforces',
              isLoggedIn: true,
              username: usernameFromUrl,
              avatar: null
            };
          }

          // Method 2: Check for English header link
          const englishUserLink = document.querySelector('a.header__login');
          if (englishUserLink && englishUserLink.textContent.trim() !== 'Enter') {
            const username = englishUserLink.textContent.trim();
            console.log('[Meow Browser] Detected user (English):', username);

            return {
              platform: 'codeforces',
              isLoggedIn: true,
              username: username,
              avatar: null
            };
          }

          // Method 3: Check top menu
          const topMenu = document.querySelector('#header .lang-chooser');
          if (topMenu) {
            const nextElement = topMenu.nextElementSibling;
            if (nextElement) {
              const profileLink = nextElement.querySelector('a[href^="/profile/"]');
              if (profileLink) {
                const username = profileLink.textContent.trim();
                console.log('[Meow Browser] Detected user (top menu):', username);

                return {
                  platform: 'codeforces',
                  isLoggedIn: true,
                  username: username,
                  avatar: null
                };
              }
            }
          }

          return {
            platform: 'codeforces',
            isLoggedIn: false
          };
        }

        // Check immediately
        const initialStatus = detectLogin();
        if (initialStatus.isLoggedIn) {
          // Send to Electron via IPC
          if (window.electronAPI && window.electronAPI.onLoginDetected) {
            window.electronAPI.onLoginDetected(initialStatus);
          }
        }

        // Watch for login changes (e.g., user logs in via AJAX)
        let lastStatus = initialStatus.isLoggedIn;
        const observer = new MutationObserver(() => {
          const currentStatus = detectLogin();
          if (currentStatus.isLoggedIn !== lastStatus) {
            lastStatus = currentStatus.isLoggedIn;
            console.log('[Meow Browser] Login status changed:', currentStatus);

            if (currentStatus.isLoggedIn && window.electronAPI && window.electronAPI.onLoginDetected) {
              window.electronAPI.onLoginDetected(currentStatus);
            }
          }
        });

        observer.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: false
        });

        console.log('[Meow Browser] Login observer started');
      })();
    `,

    luogu: `
      (function() {
        console.log('[Meow Browser] Luogu login detector initialized');

        function detectLogin() {
          // Check for user menu
          const userNav = document.querySelector('.user-nav .name');
          if (userNav) {
            const username = userNav.textContent.trim();
            const avatarImg = document.querySelector('.user-nav img.avatar');
            const avatar = avatarImg ? avatarImg.getAttribute('src') : null;

            console.log('[Meow Browser] Detected Luogu user:', username);

            return {
              platform: 'luogu',
              isLoggedIn: true,
              username: username,
              avatar: avatar
            };
          }

          return {
            platform: 'luogu',
            isLoggedIn: false
          };
        }

        // Check immediately and watch for changes
        const initialStatus = detectLogin();
        if (initialStatus.isLoggedIn && window.electronAPI && window.electronAPI.onLoginDetected) {
          window.electronAPI.onLoginDetected(initialStatus);
        }

        let lastStatus = initialStatus.isLoggedIn;
        const observer = new MutationObserver(() => {
          const currentStatus = detectLogin();
          if (currentStatus.isLoggedIn !== lastStatus) {
            lastStatus = currentStatus.isLoggedIn;
            if (currentStatus.isLoggedIn && window.electronAPI && window.electronAPI.onLoginDetected) {
              window.electronAPI.onLoginDetected(currentStatus);
            }
          }
        });

        observer.observe(document.body, { childList: true, subtree: true });
      })();
    `,

    leetcode: `
      (function() {
        console.log('[Meow Browser] LeetCode login detector initialized');

        function detectLogin() {
          // Check for user avatar/menu
          const userAvatar = document.querySelector('[data-cypress="NavbarProfileDropdown"]');
          if (userAvatar) {
            // Try to get username from profile link
            const profileLink = document.querySelector('a[href^="/u/"]');
            const username = profileLink ? profileLink.getAttribute('href').split('/').pop() : 'User';

            console.log('[Meow Browser] Detected LeetCode user:', username);

            return {
              platform: 'leetcode',
              isLoggedIn: true,
              username: username,
              avatar: null
            };
          }

          return {
            platform: 'leetcode',
            isLoggedIn: false
          };
        }

        const initialStatus = detectLogin();
        if (initialStatus.isLoggedIn && window.electronAPI && window.electronAPI.onLoginDetected) {
          window.electronAPI.onLoginDetected(initialStatus);
        }

        let lastStatus = initialStatus.isLoggedIn;
        const observer = new MutationObserver(() => {
          const currentStatus = detectLogin();
          if (currentStatus.isLoggedIn !== lastStatus) {
            lastStatus = currentStatus.isLoggedIn;
            if (currentStatus.isLoggedIn && window.electronAPI && window.electronAPI.onLoginDetected) {
              window.electronAPI.onLoginDetected(currentStatus);
            }
          }
        });

        observer.observe(document.body, { childList: true, subtree: true });
      })();
    `
  }

  return scripts[platform] || ''
}

/**
 * Check if a platform requires login for scraping
 */
export function requiresLogin(platform: string): boolean {
  // Codeforces has public API, doesn't require login
  // But we still prefer logged-in users for better UX
  return platform !== 'codeforces'
}
