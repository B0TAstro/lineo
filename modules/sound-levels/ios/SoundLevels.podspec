Pod::Spec.new do |s|
  s.name           = 'SoundLevels'
  s.version        = '0.1.0'
  s.summary        = 'Loudness envelope of a recorded clip, for the replay timeline.'
  s.description    = 'Decodes the sound track of a video file and returns its RMS per window.'
  s.license        = 'UNLICENSED'
  s.author         = 'Lineo'
  s.homepage       = 'https://github.com/B0TAstro/lineo'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    # Sample loop: optimised even in debug builds, like clip-frames.
    'SWIFT_OPTIMIZATION_LEVEL' => '-O',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
