import { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { Code2, Download, FileCode2, FolderTree } from 'lucide-react';

const RAW_ANDROID_FILES = import.meta.glob('/android-project/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export function AndroidProjectModule() {
  const fileEntries = useMemo(() => {
    return Object.entries(RAW_ANDROID_FILES)
      .map(([fullPath, content]) => ({
        path: fullPath.replace(/^\/android-project\//, ''),
        content,
      }))
      .sort((a, b) => a.path.localeCompare(b.path));
  }, []);

  const [selectedPath, setSelectedPath] = useState<string>(
    fileEntries[0]?.path || 'README.md',
  );
  const [exporting, setExporting] = useState(false);

  const selectedFile = fileEntries.find((f) => f.path === selectedPath) || fileEntries[0];

  const handleDownloadZip = async () => {
    setExporting(true);
    try {
      const zip = new JSZip();
      for (const entry of fileEntries) {
        zip.file(`AutoVisionX-Android/${entry.path}`, entry.content);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'AutoVisionX-Android-Project.zip';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
      >
        <div>
          <h1 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--av-text)' }}>
            <Code2 className="w-5 h-5" style={{ color: 'var(--av-accent)' }} />
            <span>Native Android Studio Projesi (Kotlin + Jetpack Compose)</span>
          </h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--av-muted)' }}>
            Min SDK 29 (Android 10) · Target SDK 35 (Android 15) · ARM64 · Media3 + Car App Library + Hilt + Room + Birim Testleri
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={exporting || fileEntries.length === 0}
          className="px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: 'var(--av-accent)', color: '#080C12' }}
        >
          <Download className="w-4 h-4" />
          <span>{exporting ? 'Hazırlanıyor...' : `Projeyi ZIP İndir (${fileEntries.length} dosya)`}</span>
        </button>
      </div>

      <div
        className="rounded-2xl border p-4 text-xs leading-relaxed"
        style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)', color: 'var(--av-muted)' }}
      >
        <strong style={{ color: 'var(--av-text)' }}>Derleme Durumu Beyanı:</strong> Bu web çalışma ortamında Android
        Gradle derleyicisi bulunmadığı için Kotlin dosyaları derlenmemiştir; Android Studio içinde açılıp{' '}
        <code className="font-mono-tabular">./gradlew assembleDebug</code> ve{' '}
        <code className="font-mono-tabular">./gradlew testDebugUnitTest</code> ile derlenmek üzere tam kaynak ağacı
        olarak hazırlanmıştır.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          className="lg:col-span-4 rounded-2xl border p-3 space-y-1.5 max-h-[540px] overflow-y-auto"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div className="px-2 py-1 text-xs font-semibold flex items-center gap-2" style={{ color: 'var(--av-muted)' }}>
            <FolderTree className="w-4 h-4" />
            <span>Proje Dosyaları</span>
          </div>
          {fileEntries.map((file) => {
            const active = file.path === selectedFile?.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-mono-tabular flex items-center gap-2 cursor-pointer"
                style={
                  active
                    ? { backgroundColor: 'var(--av-accent-soft)', color: 'var(--av-accent)' }
                    : { color: 'var(--av-text)' }
                }
              >
                <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{file.path}</span>
              </button>
            );
          })}
        </div>

        <div
          className="lg:col-span-8 rounded-2xl border overflow-hidden flex flex-col max-h-[540px]"
          style={{ backgroundColor: 'var(--av-surface)', borderColor: 'var(--av-border)' }}
        >
          <div
            className="px-4 py-2.5 border-b text-xs font-mono-tabular"
            style={{ backgroundColor: 'var(--av-surface-2)', borderColor: 'var(--av-border)', color: 'var(--av-text)' }}
          >
            {selectedFile?.path || 'Dosya seçilmedi'}
          </div>
          <pre
            className="p-4 text-xs font-mono-tabular overflow-auto flex-1 leading-relaxed"
            style={{ backgroundColor: 'var(--av-bg)', color: 'var(--av-text)' }}
          >
            {selectedFile?.content || ''}
          </pre>
        </div>
      </div>
    </div>
  );
}
