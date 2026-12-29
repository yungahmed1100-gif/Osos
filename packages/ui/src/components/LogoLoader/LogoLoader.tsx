import styles from './loading-anim.module.css'

const LogoLoader = () => (
  <div className="w-full h-full flex flex-col items-center justify-center">
    <svg
      width="64"
      height="50"
      viewBox="0 0 266 207"
      fill="hsl(var(--brand-default))"
      xmlns="http://www.w3.org/2000/svg"
      className={styles['loading']}
      aria-hidden="true"
    >
      <path d="M198 75H250C258.8 75 266 82.2 266 91V117C266 125.8 258.8 133 250 133H230C205.7 133 186 152.7 186 177V191C186 199.8 178.8 207 170 207H16C7.2 207 0 199.8 0 191V165C0 156.2 7.2 149 16 149H148C175.6 149 198 126.6 198 99V75Z" />
      <path d="M72 75H182V96C182 117 166 133 148 133H72C63.2 133 56 125.8 56 117V91C56 82.2 63.2 75 72 75Z" />
      <rect x="111" width="155" height="58" rx="16" />
    </svg>
  </div>
)

export default LogoLoader
