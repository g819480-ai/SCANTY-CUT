Pod::Spec.new do |s|
  s.name = 'ScantyMediaPicker'
  s.version = '0.1.0'
  s.summary = 'Native ordered PhotosUI picker for SCANTY CUT'
  s.license = { :type => 'MIT' }
  s.homepage = 'https://github.com/g819480-ai/SCANTY-CUT'
  s.author = { 'SCANTY CUT' => 'scanty-cut@example.invalid' }
  s.source = { :git => 'https://github.com/g819480-ai/SCANTY-CUT.git', :tag => s.version.to_s }
  s.source_files = 'Sources/**/*.{swift,h,m}'
  s.ios.deployment_target = '15.0'
  s.swift_version = '5.7'
  s.dependency 'Capacitor'
end
