// Writes a subject mask for a photograph: white where the subject is, black
// for the background. macOS 14 or later; uses the on-device Vision framework,
// so the photograph never leaves the machine.
//
//   swift scripts/subject-mask.swift <photo> <mask.png>
//
// The mask is committed next to its photograph and read by scripts/dither.mts,
// so this only needs to run again when the photograph changes.

import AppKit
import CoreImage
import Vision

let arguments = CommandLine.arguments
guard arguments.count == 3 else {
  FileHandle.standardError.write("usage: swift subject-mask.swift <photo> <mask.png>\n".data(using: .utf8)!)
  exit(2)
}

let photoURL = URL(fileURLWithPath: arguments[1])
let maskURL = URL(fileURLWithPath: arguments[2])

guard let source = CIImage(contentsOf: photoURL, options: [.applyOrientationProperty: true]) else {
  FileHandle.standardError.write("Could not read \(photoURL.path)\n".data(using: .utf8)!)
  exit(1)
}

let context = CIContext()
let request = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(ciImage: source)

do {
  try handler.perform([request])
  guard let observation = request.results?.first else {
    FileHandle.standardError.write("No subject found in \(photoURL.path)\n".data(using: .utf8)!)
    exit(1)
  }
  let buffer = try observation.generateScaledMaskForImage(forInstances: observation.allInstances, from: handler)
  let mask = CIImage(cvPixelBuffer: buffer)
  guard let grey = CGColorSpace(name: CGColorSpace.linearGray) else { exit(1) }
  try context.writePNGRepresentation(of: mask, to: maskURL, format: .L8, colorSpace: grey)
  print("Wrote \(maskURL.path) (\(Int(mask.extent.width)) x \(Int(mask.extent.height)))")
} catch {
  FileHandle.standardError.write("Vision failed: \(error)\n".data(using: .utf8)!)
  exit(1)
}
