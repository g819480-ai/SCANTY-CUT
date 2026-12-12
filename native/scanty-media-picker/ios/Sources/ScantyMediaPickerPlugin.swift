import Capacitor
import PhotosUI
import UniformTypeIdentifiers

@objc(ScantyMediaPickerPlugin)
public final class ScantyMediaPickerPlugin: CAPPlugin, PHPickerViewControllerDelegate {
    @objc func pick(_ call: CAPPluginCall) {
        guard pendingCall == nil else {
            call.reject("A media picker is already open.")
            return
        }

        let kind = call.getString("kind") ?? "video"
        var configuration = PHPickerConfiguration(photoLibrary: .shared())
        configuration.filter = kind == "photo" ? .images : .videos
        configuration.selectionLimit = 0
        if #available(iOS 15.0, *) {
            configuration.selection = .ordered
        }
        configuration.preferredAssetRepresentationMode = .current

        let picker = PHPickerViewController(configuration: configuration)
        picker.delegate = self
        pendingCall = call
        DispatchQueue.main.async { [weak self] in
            self?.bridge?.viewController?.present(picker, animated: true)
        }
    }

    public func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        let call = pendingCall
        pendingCall = nil
        picker.dismiss(animated: true)
        guard let call else { return }

        Task {
            do {
                let files = try await loadFiles(results: results)
                call.resolve(["files": files])
            } catch {
                call.reject("Could not import selected media.", nil, error)
            }
        }
    }

    private var pendingCall: CAPPluginCall?

    private func loadFiles(results: [PHPickerResult]) async throws -> [[String: Any]] {
        var files: [[String: Any]] = []
        for (index, result) in results.enumerated() {
            let provider = result.itemProvider
            let typeIdentifier = provider.registeredTypeIdentifiers.first ?? UTType.data.identifier
            let type = UTType(typeIdentifier) ?? .data
            let temporaryURL = try await copyFileRepresentation(provider: provider, typeIdentifier: typeIdentifier, index: index)
            let name = provider.suggestedName ?? "scanty-cut-\(index + 1).\(type.preferredFilenameExtension ?? "media")"
            let finalURL = try preserveName(fileURL: temporaryURL, name: name, type: type)
            let values = try finalURL.resourceValues(forKeys: [.fileSizeKey])
            files.append([
                "uri": finalURL.absoluteString,
                "name": finalURL.lastPathComponent,
                "mimeType": type.preferredMIMEType ?? "application/octet-stream",
                "size": values.fileSize ?? 0,
            ])
        }
        return files
    }

    private func copyFileRepresentation(provider: NSItemProvider, typeIdentifier: String, index: Int) async throws -> URL {
        try await withCheckedThrowingContinuation { continuation in
            provider.loadFileRepresentation(forTypeIdentifier: typeIdentifier) { sourceURL, error in
                if let error {
                    continuation.resume(throwing: error)
                    return
                }
                guard let sourceURL else {
                    continuation.resume(throwing: NSError(
                        domain: "ScantyMediaPicker",
                        code: 1,
                        userInfo: [NSLocalizedDescriptionKey: "The selected asset has no file representation."]
                    ))
                    return
                }
                do {
                    let destination = FileManager.default.temporaryDirectory
                        .appendingPathComponent("scanty-cut-\(UUID().uuidString)-\(index)")
                    try FileManager.default.copyItem(at: sourceURL, to: destination)
                    continuation.resume(returning: destination)
                } catch {
                    continuation.resume(throwing: error)
                }
            }
        }
    }

    private func preserveName(fileURL: URL, name: String, type: UTType) throws -> URL {
        let safeName = name.isEmpty
            ? "scanty-cut-media.\(type.preferredFilenameExtension ?? "media")"
            : name
        let destination = fileURL.deletingLastPathComponent()
            .appendingPathComponent("\(UUID().uuidString)-\(safeName)")
        try FileManager.default.moveItem(at: fileURL, to: destination)
        return destination
    }
}
