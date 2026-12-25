// The star of the favorites.

import styles from "./models-view.module.css";

/** A star, filled (`on`) or drawn by its edge. */
export function Star({ on }: { readonly on: boolean }) {
	return (
		<svg aria-hidden="true" className={on ? styles.filled : styles.edge} viewBox="0 0 24 24">
			<path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
		</svg>
	);
}
