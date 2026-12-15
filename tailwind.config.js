/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html",
  ],
  theme: {
  	container: {
  		center: true,
  		padding: '2rem',
  		screens: {
  			'2xl': '1400px'
  		}
  	},
  	extend: {
  		fontFamily: {
  			sans: [
  				'Inter',
  				'system-ui',
  				'-apple-system',
  				'BlinkMacSystemFont',
  				'Segoe UI',
  				'Roboto',
  				'sans-serif'
  			],
  			mono: [
  				'source-code-pro',
  				'Menlo',
  				'Monaco',
  				'Consolas',
  				'Courier New',
  				'monospace'
  			]
  		},
  		colors: {
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			success: {
  				DEFAULT: 'hsl(var(--success))',
  				foreground: 'hsl(var(--success-foreground))'
  			},
  			warning: {
  				DEFAULT: 'hsl(var(--warning))',
  				foreground: 'hsl(var(--warning-foreground))'
  			},
  			// New client design (pms-client-design): extra surfaces, chat and navy brand panel
  			subtle: 'hsl(var(--subtle))',
  			'line-strong': 'hsl(var(--line-strong))',
  			chat: {
  				wall: 'hsl(var(--chat-wall))',
  				in: 'hsl(var(--chat-in))',
  				out: 'hsl(var(--chat-out))',
  				meta: 'hsl(var(--chat-meta))'
  			},
  			navy: {
  				DEFAULT: 'hsl(var(--navy))',
  				foreground: 'hsl(var(--navy-foreground))',
  				muted: 'hsl(var(--navy-muted))',
  				active: 'hsl(var(--navy-active))'
  			}
  		},
  		borderRadius: {
  			xl: 'calc(var(--radius) + 4px)',
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		spacing: {
  			'18': '4.5rem',
  			'22': '5.5rem',
  			'88': '22rem',
  			'112': '28rem',
  			'128': '32rem'
  		},
  		fontSize: {
  			'2xs': [
  				'0.625rem',
  				{
  					lineHeight: '0.875rem'
  				}
  			]
  		},
  		boxShadow: {
  			sm: 'hsla(220, 30%, 5%, 0.07) 0px 1px 4px 0px',
  			DEFAULT: 'hsla(220, 30%, 5%, 0.07) 0px 4px 16px 0px, hsla(220, 25%, 10%, 0.07) 0px 8px 16px -5px',
  			md: 'hsla(220, 30%, 5%, 0.07) 0px 4px 16px 0px, hsla(220, 25%, 10%, 0.07) 0px 8px 16px -5px',
  			lg: 'hsla(220, 30%, 5%, 0.1) 0px 8px 32px 0px, hsla(220, 25%, 10%, 0.1) 0px 16px 32px -10px',
  			// New client design
  			xs: '0 1px 2px 0 rgb(16 24 40 / 0.05)',
  			card: '0 1px 2px 0 rgb(16 24 40 / 0.04), 0 1px 3px 0 rgb(16 24 40 / 0.04)',
  			raised: '0 1px 2px 0 rgb(16 24 40 / 0.04), 0 8px 24px -6px rgb(16 24 40 / 0.12)',
  			pop: '0 16px 40px -12px rgb(16 24 40 / 0.28), 0 4px 10px -4px rgb(16 24 40 / 0.10)',
  			'inner-highlight': 'inset 0 1px 0 0 rgb(255 255 255 / 0.12)'
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			},
  			'fade-in': {
  				from: {
  					opacity: '0',
  					transform: 'translateY(4px)'
  				},
  				to: {
  					opacity: '1',
  					transform: 'translateY(0)'
  				}
  			},
  			'fade-out': {
  				from: {
  					opacity: '1',
  					transform: 'translateY(0)'
  				},
  				to: {
  					opacity: '0',
  					transform: 'translateY(4px)'
  				}
  			},
  			// New client design
  			'fade-up': {
  				from: { opacity: '0', transform: 'translateY(8px)' },
  				to: { opacity: '1', transform: 'none' }
  			},
  			'message-in': {
  				from: { opacity: '0', transform: 'translateY(6px) scale(0.98)' },
  				to: { opacity: '1', transform: 'none' }
  			},
  			shimmer: {
  				to: { transform: 'translateX(100%)' }
  			},
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out',
  			'fade-in': 'fade-in 0.2s ease-out',
  			'fade-out': 'fade-out 0.2s ease-out',
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out',
  			// New client design. "backwards" fill leaves no transform behind once
  			// the animation ends, so fixed/sticky children keep their position.
  			'fade-up': 'fade-up 0.45s cubic-bezier(0.16, 1, 0.3, 1) backwards',
  			'message-in': 'message-in 0.25s cubic-bezier(0.16, 1, 0.3, 1) backwards',
  			shimmer: 'shimmer 1.6s ease-in-out infinite'
  		}
  	}
  },
  plugins: [require('tailwindcss-animate')],
};
