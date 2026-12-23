import { useWindowDimensions } from 'react-native';

/** True when there is room for two columns and side navigation: a computer window, or a tablet on its side. */
export const useWide = () => useWindowDimensions().width >= 900;

/** Forms and settings stop here, because longer lines and boxes are harder to read and fill in. */
export const FORM_WIDTH = 600;
