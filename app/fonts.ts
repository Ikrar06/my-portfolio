import { GeistMono } from 'geist/font/mono'
import { GeistPixelSquare } from 'geist/font/pixel/square'
import { GeistSans } from 'geist/font/sans'

/** Text, labels and the bitmap accent face. Each exposes a CSS variable. */
export const fontVariables = [GeistSans.variable, GeistMono.variable, GeistPixelSquare.variable].join(' ')
