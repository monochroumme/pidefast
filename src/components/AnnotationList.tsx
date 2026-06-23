import { Button, Empty, Flex, Typography } from 'antd'
import type { Annotation } from '../types/pdf'
import './AnnotationList.scss'

const { Text, Title } = Typography

type AnnotationListProps = {
  annotations: Annotation[]
  onRemove: (id: string) => void
}

export function AnnotationList({ annotations, onRemove }: AnnotationListProps) {
  return (
    <div className="annotation-list">
      <Title level={2}>Overlays</Title>
      {annotations.length ? (
        <Flex vertical className="annotation-list__rows">
          {annotations.map((annotation) => (
            <Flex
              align="center"
              className="annotation-list__row"
              gap={12}
              justify="space-between"
              key={annotation.id}
            >
              <Text ellipsis>
                Page {annotation.pageNumber}:{' '}
                {annotation.type === 'text' ? annotation.text : annotation.name}
              </Text>
              <Button
                danger
                size="small"
                onClick={() => onRemove(annotation.id)}
              >
                Remove
              </Button>
            </Flex>
          ))}
        </Flex>
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No overlays placed yet" />
      )}
    </div>
  )
}
