import {
  Alert,
  Button,
  Card,
  ColorPicker,
  Divider,
  Flex,
  Input,
  InputNumber,
  Select,
  Space,
  Tabs,
  Typography,
  Upload,
} from 'antd'
import type { Annotation, FontVariant, ImageDraft, ToolMode } from '../types/pdf'
import { outputName } from '../lib/pdfExport'
import './ToolPanel.scss'

const { Text, Title } = Typography

type ToolPanelProps = {
  pdfName: string
  mode: ToolMode
  text: string
  textWidth: number
  fontSize: number
  fontVariant: FontVariant
  textColor: string
  imageDraft: ImageDraft
  selectedAnnotation: Annotation | null
  editedPdfUrl: string | null
  status: string
  canCreateOutput: boolean
  canUseEditSession: boolean
  onModeChange: (mode: ToolMode) => void
  onPdfUpload: (file: File | null) => void
  onTextChange: (text: string) => void
  onTextWidthChange: (width: number) => void
  onFontSizeChange: (fontSize: number) => void
  onFontVariantChange: (variant: FontVariant) => void
  onTextColorChange: (color: string) => void
  onSelectedTextChange: (
    updates: Partial<Pick<Extract<Annotation, { type: 'text' }>, 'text' | 'width' | 'fontSize' | 'color' | 'variant'>>,
  ) => void
  onSelectedImageResize: (dimension: 'width' | 'height', value: number) => void
  onImageUpload: (file: File | null) => void
  onExport: () => void
  onPrint: () => void
  onSaveEdits: () => void
  onLoadEdits: (file: File | null) => void
}

export function ToolPanel({
  pdfName,
  mode,
  text,
  textWidth,
  fontSize,
  fontVariant,
  textColor,
  imageDraft,
  selectedAnnotation,
  editedPdfUrl,
  status,
  canCreateOutput,
  canUseEditSession,
  onModeChange,
  onPdfUpload,
  onTextChange,
  onTextWidthChange,
  onFontSizeChange,
  onFontVariantChange,
  onTextColorChange,
  onSelectedTextChange,
  onSelectedImageResize,
  onImageUpload,
  onExport,
  onPrint,
  onSaveEdits,
  onLoadEdits,
}: ToolPanelProps) {
  return (
    <aside className="tool-panel" aria-label="PDF editing tools">
      <div className="brand">
        <img className="brand__logo" src="/pidefast_logo.svg" alt="" />
        <div>
          <Title level={1}>PiDeFast</Title>
        </div>
      </div>


      <Alert title={status} type="info" showIcon />

      <Upload
        accept="application/pdf,.pdf"
        beforeUpload={(file) => {
          onPdfUpload(file)
          return false
        }}
        maxCount={1}
        showUploadList={false}
        styles={{
          root: { display: 'block', width: '100%' },
          trigger: { display: 'block', width: '100%' },
        }}
      >
        <Button block type="primary">Upload PDF</Button>
      </Upload>

      <Flex gap={8}>
        <Button
          block
          onClick={onSaveEdits}
          disabled={!canUseEditSession}
        >
          Save edits
        </Button>
        <Upload
          accept=".pdfast,application/json"
          beforeUpload={(file) => {
            onLoadEdits(file)
            return false
          }}
          disabled={!canUseEditSession}
          maxCount={1}
          showUploadList={false}
          styles={{
            root: { display: 'block', width: '100%' },
            trigger: { display: 'block', width: '100%' },
          }}
        >
          <Button block disabled={!canUseEditSession}>
            Load edits
          </Button>
        </Upload>
      </Flex>

      <Tabs
        activeKey={mode}
        onChange={(key) => onModeChange(key as ToolMode)}
        type={'card'}
        items={[
          {
            key: 'text',
            label: 'Text',
            children: (
              <Card size="small">
                <Space orientation="vertical" size="middle" className="panel-stack">
                  <Flex vertical gap={6}>
                    <Text strong>Text</Text>
                    <Input.TextArea
                      value={text}
                      rows={3}
                      onChange={(event) => onTextChange(event.target.value)}
                    />
                  </Flex>

                  <Flex gap={10}>
                    <Flex vertical gap={6} flex={1}>
                      <Text strong>Size</Text>
                      <Space.Compact className="full-width">
                        <InputNumber
                          className="full-width"
                          min={6}
                          max={96}
                          value={fontSize}
                          onChange={(value) => onFontSizeChange(value ?? fontSize)}
                        />
                        <span className="input-suffix">pt</span>
                      </Space.Compact>
                    </Flex>
                    <Flex vertical gap={6} flex={1}>
                      <Text strong>Color</Text>
                      <ColorPicker
                        showText
                        value={textColor}
                        onChange={(_, hex) => onTextColorChange(hex)}
                      />
                    </Flex>
                  </Flex>

                  <Flex vertical gap={6}>
                    <Text strong>Wrap width</Text>
                    <Space.Compact className="full-width">
                      <InputNumber
                        className="full-width"
                        min={24}
                        max={1200}
                        value={textWidth}
                        onChange={(value) => onTextWidthChange(value ?? textWidth)}
                      />
                      <span className="input-suffix">pt</span>
                    </Space.Compact>
                  </Flex>

                  <Flex vertical gap={6}>
                    <Text strong>Times New Roman face</Text>
                    <Select
                      value={fontVariant}
                      options={[
                        { value: 'regular', label: 'Regular' },
                        { value: 'bold', label: 'Bold' },
                        { value: 'italic', label: 'Italic' },
                        { value: 'boldItalic', label: 'Bold Italic' },
                      ]}
                      onChange={(value) => onFontVariantChange(value)}
                    />
                  </Flex>
                </Space>
              </Card>
            ),
          },
          {
            key: 'image',
            label: 'Image',
            children: (
              <Card size="small">
                <Space orientation="vertical" size="small" className="panel-stack">
                  <Upload
                    accept="image/png,image/jpeg"
                    beforeUpload={(file) => {
                      onImageUpload(file)
                      return false
                    }}
                    maxCount={1}
                    showUploadList={false}
                  >
                    <Button block>Upload PNG/JPG</Button>
                  </Upload>
                  <Text type="secondary">
                    {imageDraft
                      ? `${imageDraft.name} (${imageDraft.width} x ${imageDraft.height})`
                      : 'No image selected'}
                  </Text>
                </Space>
              </Card>
            ),
          },
          {
            key: 'move',
            label: 'Move',
            children: (
              <Card size="small">
                <Text type="secondary">Drag an existing overlay on the page.</Text>
              </Card>
            ),
          },
        ]}
      />

      {selectedAnnotation ? (
        <Card
          size="small"
          title={
            selectedAnnotation.type === 'text'
              ? 'Selected text'
              : 'Selected image'
          }
        >
          {selectedAnnotation.type === 'text' ? (
            <Space orientation="vertical" size="middle" className="panel-stack">
              <Flex vertical gap={6}>
                <Text strong>Text</Text>
                <Input.TextArea
                  value={selectedAnnotation.text}
                  rows={3}
                  onChange={(event) =>
                    onSelectedTextChange({ text: event.target.value })
                  }
                />
              </Flex>

              <Flex gap={10}>
                <Flex vertical gap={6} flex={1}>
                  <Text strong>Size</Text>
                  <Space.Compact className="full-width">
                    <InputNumber
                      className="full-width"
                      min={6}
                      max={96}
                      value={selectedAnnotation.fontSize}
                      onChange={(value) =>
                        onSelectedTextChange({
                          fontSize: value ?? selectedAnnotation.fontSize,
                        })
                      }
                    />
                    <span className="input-suffix">pt</span>
                  </Space.Compact>
                </Flex>
                <Flex vertical gap={6} flex={1}>
                  <Text strong>Width</Text>
                  <Space.Compact className="full-width">
                    <InputNumber
                      className="full-width"
                      min={24}
                      max={1200}
                      value={selectedAnnotation.width}
                      onChange={(value) =>
                        onSelectedTextChange({
                          width: value ?? selectedAnnotation.width,
                        })
                      }
                    />
                    <span className="input-suffix">pt</span>
                  </Space.Compact>
                </Flex>
              </Flex>

              <Flex vertical gap={6}>
                <Text strong>Color</Text>
                <ColorPicker
                  showText
                  value={selectedAnnotation.color}
                  onChange={(_, hex) => onSelectedTextChange({ color: hex })}
                />
              </Flex>

              <Flex vertical gap={6}>
                <Text strong>Times New Roman face</Text>
                <Select
                  value={selectedAnnotation.variant}
                  options={[
                    { value: 'regular', label: 'Regular' },
                    { value: 'bold', label: 'Bold' },
                    { value: 'italic', label: 'Italic' },
                    { value: 'boldItalic', label: 'Bold Italic' },
                  ]}
                  onChange={(value) => onSelectedTextChange({ variant: value })}
                />
              </Flex>
            </Space>
          ) : (
            <Space orientation="vertical" size="middle" className="panel-stack">
              <Text type="secondary">{selectedAnnotation.name}</Text>
              <Flex gap={10}>
                <Flex vertical gap={6} flex={1}>
                  <Text strong>Width</Text>
                  <Space.Compact className="full-width">
                    <InputNumber
                      className="full-width"
                      min={1}
                      max={1200}
                      value={Math.round(selectedAnnotation.width)}
                      onChange={(value) =>
                        onSelectedImageResize(
                          'width',
                          value ?? selectedAnnotation.width,
                        )
                      }
                    />
                    <span className="input-suffix">pt</span>
                  </Space.Compact>
                </Flex>
                <Flex vertical gap={6} flex={1}>
                  <Text strong>Height</Text>
                  <Space.Compact className="full-width">
                    <InputNumber
                      className="full-width"
                      min={1}
                      max={1200}
                      value={Math.round(selectedAnnotation.height)}
                      onChange={(value) =>
                        onSelectedImageResize(
                          'height',
                          value ?? selectedAnnotation.height,
                        )
                      }
                    />
                    <span className="input-suffix">pt</span>
                  </Space.Compact>
                </Flex>
              </Flex>
              <Text type="secondary">Aspect ratio is preserved.</Text>
            </Space>
          )}
        </Card>
      ) : null}

      <Card size="small" title="Output">
        <Space orientation="vertical" size="small" className="panel-stack">
          <Flex gap={8}>
            <Button
              block
              type="primary"
              onClick={onExport}
              disabled={!canCreateOutput}
            >
              Export
            </Button>
            <Button block onClick={onPrint} disabled={!canCreateOutput}>
              Print
            </Button>
          </Flex>
          {editedPdfUrl ? (
            <>
              <Divider className="compact-divider" />
              <Button
                block
                href={editedPdfUrl}
                download={outputName(pdfName)}
              >
                Download edited PDF
              </Button>
            </>
          ) : null}
        </Space>
      </Card>
    </aside>
  )
}
