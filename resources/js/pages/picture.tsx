import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { getMyPictureBlob, uploadMyPicture } from '../api/meApi'
import { Header } from '../components/Header'
import { ErrorMessage, Loading } from '../components/StatusMessage'
import { SuccessMessage } from '../components/SuccessMessage'
import { useAxios } from '../hooks/useAxios'
import { getErrorMessage } from '../utils/getErrorMessage'
import { mountPage } from '../utils/mountPage'

const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp']

const hasAllowedExtension = (fileName: string): boolean => {
    const extension = fileName.split('.').pop()?.toLowerCase() ?? ''
    return ALLOWED_EXTENSIONS.includes(extension)
}

const PicturePage = () => {
    const { data: currentBlob, error, isLoading, reload } = useAxios<Blob | null>((signal) => getMyPictureBlob(signal), [])
    const [currentUrl, setCurrentUrl] = useState<string | null>(null)
    const [file, setFile] = useState<File | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const [formError, setFormError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')
    const [isSending, setIsSending] = useState(false)
    const fileInput = useRef<HTMLInputElement>(null)

    // blob baixado -> URL local para <img>; libera a URL antiga ao trocar/sair
    useEffect(() => {
        if (!currentBlob) {
            setCurrentUrl(null)
            return
        }
        const url = URL.createObjectURL(currentBlob)
        setCurrentUrl(url)
        return () => URL.revokeObjectURL(url)
    }, [currentBlob])

    // preview do arquivo escolhido, antes de enviar
    useEffect(() => {
        if (!file) {
            setPreviewUrl(null)
            return
        }
        const url = URL.createObjectURL(file)
        setPreviewUrl(url)
        return () => URL.revokeObjectURL(url)
    }, [file])

    const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
        setSuccessMessage('')
        const chosen = event.target.files?.[0] ?? null
        if (!chosen) {
            setFile(null)
            return
        }
        if (!hasAllowedExtension(chosen.name)) {
            setFile(null)
            setFormError(`Extensão inválida. Use: ${ALLOWED_EXTENSIONS.join(', ')}.`)
            event.target.value = ''
            return
        }
        setFormError('')
        setFile(chosen)
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!file) {
            setFormError('Escolha uma imagem antes de enviar.')
            return
        }
        setFormError('')
        setIsSending(true)
        try {
            await uploadMyPicture(file)
            setFile(null)
            if (fileInput.current) {
                fileInput.current.value = ''
            }
            setSuccessMessage('Foto enviada com sucesso.')
            reload()
        } catch (err) {
            setFormError(getErrorMessage(err))
        }
        setIsSending(false)
    }

    const renderCurrent = () => {
        if (isLoading) {
            return <Loading text="Carregando foto…" />
        }
        if (error) {
            return <ErrorMessage message={error} onRetry={reload} />
        }
        if (!currentUrl) {
            return <p className="muted">Você ainda não enviou uma foto.</p>
        }
        return <img className="picture" src={currentUrl} alt="Minha foto atual" />
    }

    return (
        <>
            <Header />
            <main className="container narrow">
                <h1>Minha foto</h1>
                <section className="card">
                    <h2>Foto atual</h2>
                    {renderCurrent()}
                </section>
                <form className="card form" onSubmit={handleSubmit}>
                    <h2>Enviar nova foto</h2>
                    <input ref={fileInput} type="file" accept=".jpg,.jpeg,.png,.gif,.webp" onChange={handleFile} />
                    {previewUrl && (
                        <figure>
                            <img className="picture" src={previewUrl} alt="Pré-visualização" />
                            <figcaption className="muted">Pré-visualização (ainda não enviada)</figcaption>
                        </figure>
                    )}
                    {formError && <ErrorMessage message={formError} />}
                    {successMessage && <SuccessMessage message={successMessage} />}
                    <button type="submit" className="button" disabled={isSending || !file}>
                        {isSending ? 'Enviando…' : 'Enviar'}
                    </button>
                </form>
            </main>
        </>
    )
}

mountPage(PicturePage, { isProtected: true })
