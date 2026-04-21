import React, { useState, useEffect } from 'react';
import {
  Box, Heading, VStack, HStack, Card, CardBody, CardHeader, Button, Text, Badge, 
  Textarea, Select, NumberInput, NumberInputField, NumberInputStepper, NumberIncrementStepper, NumberDecrementStepper,
  List, ListItem, ListIcon, useToast, Tabs, TabList, TabPanels, Tab, TabPanel,
  Alert, AlertIcon, Stat, StatLabel, StatNumber, StatHelpText, Progress, Divider,
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalFooter, ModalBody, ModalCloseButton,
  useDisclosure, FormControl, FormLabel, Input
} from '@chakra-ui/react';
import { 
  CheckCircleIcon, WarningIcon, InfoIcon, 
  StarIcon, TimeIcon
} from '@chakra-ui/icons';
import API_URL from '../config';

const FEEDBACK_TYPES = [
  { value: 'team_composition', label: 'Team Composition' },
  { value: 'workload_balance', label: 'Workload Balance' },
  { value: 'skill_match', label: 'Skill Match' },
  { value: 'diversity', label: 'Diversity' },
  { value: 'general', label: 'General' }
];


export default function Collaboration() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [feedback, setFeedback] = useState([]);
  const [messages, setMessages] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState({ id: '1', name: 'Current User' });
  
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [activeModal, setActiveModal] = useState('');

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchCollaborationData();
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const response = await fetch(`${API_URL}/projects/`);
      const data = await response.json();
      setProjects(data);
      if (data.length > 0) {
        setSelectedProject(data[0].id || data[0]._id);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  const fetchCollaborationData = async () => {
    setLoading(true);
    try {
      const [feedbackRes, summaryRes, messagesRes] = await Promise.all([
        fetch(`${API_URL}/collaboration/feedback/${selectedProject}`),
        fetch(`${API_URL}/collaboration/summary/${selectedProject}`),
        fetch(`${API_URL}/collaboration/comments/${selectedProject}`)
      ]);

      const feedbackData = await feedbackRes.json();
      const summaryData = await summaryRes.json();
      const messagesData = await messagesRes.json();

      setFeedback(feedbackData);
      setSummary(summaryData);
      setMessages(messagesData);
    } catch (error) {
      console.error('Error fetching collaboration data:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch collaboration data',
        status: 'error',
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async (feedbackData) => {
    try {
      const response = await fetch(`${API_URL}/collaboration/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...feedbackData,
          project_id: selectedProject,
          user_id: currentUser.id,
          user_name: currentUser.name,
          created_at: new Date().toISOString()
        })
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Feedback submitted successfully',
          status: 'success',
          duration: 3000,
        });
        fetchCollaborationData();
        onClose();
      } else {
        const errorData = await response.json();
        toast({
          title: 'Error',
          description: errorData.detail || 'Failed to submit feedback',
          status: 'error',
          duration: 5000,
        });
      }
    } catch (error) {
      console.error('Feedback submission error:', error);
      toast({
        title: 'Error',
        description: 'Network error or server unavailable',
        status: 'error',
        duration: 5000,
      });
    }
  };



  const openModal = (modalType) => {
    setActiveModal(modalType);
    onOpen();
  };

  const renderFeedbackModal = () => (
    <Modal isOpen={isOpen && activeModal === 'feedback'} onClose={onClose}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Submit Feedback</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <FeedbackForm onSubmit={handleSubmitFeedback} />
        </ModalBody>
      </ModalContent>
    </Modal>
  );


  return (
    <Box maxW="6xl" mx="auto" py={8}>
      <VStack spacing={6} align="stretch">
        <HStack justify="space-between">
          <Heading size="lg" color="pueblo.700">Team Collaboration</Heading>
          <Select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            w="300px"
          >
            {projects.map((project) => (
              <option key={project.id || project._id} value={project.id || project._id}>
                {project.name}
              </option>
            ))}
          </Select>
        </HStack>

        {summary && (
          <Card bg="pueblo.50" shadow="sm">
            <CardHeader>
              <Heading size="md" color="pueblo.700">Collaboration Summary</Heading>
            </CardHeader>
            <CardBody>
              <HStack spacing={8}>
                <Stat>
                  <StatLabel>Overall Satisfaction</StatLabel>
                  <StatNumber color="pueblo.600">
                    {(summary.overall_satisfaction * 100).toFixed(1)}%
                  </StatNumber>
                  <StatHelpText>
                    <Progress value={summary.overall_satisfaction * 100} colorScheme="pueblo" size="sm" />
                  </StatHelpText>
                </Stat>
                <Stat>
                  <StatLabel>Feedback Count</StatLabel>
                  <StatNumber color="pueblo.600">{summary.feedback_count}</StatNumber>
                  <StatHelpText>Total feedback received</StatHelpText>
                </Stat>
                <Stat>
                  <StatLabel>Average Rating</StatLabel>
                  <StatNumber color="pueblo.600">{summary.average_rating.toFixed(1)}/5</StatNumber>
                  <StatHelpText>Based on feedback</StatHelpText>
                </Stat>
                <Stat>
                  <StatLabel>Active Projects</StatLabel>
                  <StatNumber color="pueblo.600">{summary.active_projects || 0}</StatNumber>
                  <StatHelpText>Currently active</StatHelpText>
                </Stat>
              </HStack>
            </CardBody>
          </Card>
        )}

        <Tabs variant="enclosed" colorScheme="pueblo">
          <TabList>
            <Tab>Feedback</Tab>
            <Tab>Message Board</Tab>
          </TabList>

          <TabPanels>
            <TabPanel>
              <FeedbackTab 
                feedback={feedback} 
                onAddFeedback={() => openModal('feedback')}
                loading={loading}
              />
            </TabPanel>
            <TabPanel>
              <MessageBoardTab 
                messages={messages} 
                selectedProject={selectedProject} 
                currentUser={currentUser}
                onMessageAdded={fetchCollaborationData}
                loading={loading}
              />
            </TabPanel>
          </TabPanels>
        </Tabs>

        {renderFeedbackModal()}
      </VStack>
    </Box>
  );
}

// Message Board Tab Component
function MessageBoardTab({ messages, selectedProject, currentUser, onMessageAdded, loading }) {
  const [newMsg, setNewMsg] = useState('');
  const toast = useToast();

  const handleSend = async () => {
    if (!newMsg.trim()) return;
    try {
      const response = await fetch(`${API_URL}/collaboration/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: selectedProject,
          user_id: currentUser.id,
          user_name: currentUser.name,
          text: newMsg
        })
      });
      if (response.ok) {
        setNewMsg('');
        onMessageAdded();
      } else {
        toast({ title: 'Error sending message', status: 'error' });
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <VStack spacing={4} align="stretch">
      <Card bg="white" shadow="sm">
        <CardBody>
          <VStack maxH="400px" overflowY="auto" spacing={4} align="stretch" mb={4} p={2}>
            {loading ? <Text>Loading...</Text> : messages.length === 0 ? <Text color="gray.500">No messages yet. Start the conversation!</Text> : messages.map(msg => (
              <Box key={msg.id} bg="gray.50" p={3} borderRadius="md" borderLeft="4px solid" borderLeftColor="pueblo.500">
                <HStack justify="space-between" mb={1}>
                  <Text fontWeight="bold" fontSize="sm" color="pueblo.800">{msg.user_name}</Text>
                  <Text fontSize="xs" color="gray.500">{new Date(msg.created_at).toLocaleString()}</Text>
                </HStack>
                <Text fontSize="md">{msg.text}</Text>
              </Box>
            ))}
          </VStack>
          <Divider mb={4} />
          <HStack>
            <Input 
              placeholder="Type a message..." 
              value={newMsg} 
              onChange={e => setNewMsg(e.target.value)}
              onKeyPress={e => e.key === 'Enter' && handleSend()}
            />
            <Button colorScheme="pueblo" onClick={handleSend}>Send</Button>
          </HStack>
        </CardBody>
      </Card>
    </VStack>
  );
}

// Feedback Tab Component
function FeedbackTab({ feedback, onAddFeedback, loading }) {
  return (
    <VStack spacing={4} align="stretch">
      <HStack justify="space-between">
        <Heading size="md" color="pueblo.700">Project Feedback</Heading>
        <Button colorScheme="pueblo" onClick={onAddFeedback} leftIcon={<StarIcon />}>
          Add Feedback
        </Button>
      </HStack>

      {loading ? (
        <Text>Loading feedback...</Text>
      ) : feedback.length === 0 ? (
        <Alert status="info">
          <AlertIcon />
          No feedback yet. Be the first to provide feedback!
        </Alert>
      ) : (
        <VStack spacing={4} align="stretch">
          {feedback.map((item) => (
            <Card key={item.id} bg="white" shadow="sm">
              <CardBody>
                <VStack align="stretch" spacing={3}>
                  <HStack justify="space-between">
                    <HStack>
                      <Badge colorScheme="pueblo">{item.feedback_type}</Badge>
                      <Text fontWeight="bold">{item.user_name}</Text>
                    </HStack>
                    <HStack>
                      <Text fontSize="sm" color="gray.500">
                        {new Date(item.created_at).toLocaleDateString()}
                      </Text>
                      <HStack spacing={1}>
                        {[...Array(5)].map((_, i) => (
                          <StarIcon 
                            key={i} 
                            color={i < item.rating ? "pueblo.500" : "gray.300"} 
                            boxSize={4}
                          />
                        ))}
                      </HStack>
                    </HStack>
                  </HStack>
                  <Text>{item.comment}</Text>
                </VStack>
              </CardBody>
            </Card>
          ))}
        </VStack>
      )}
    </VStack>
  );
}




// Feedback Form Component
function FeedbackForm({ onSubmit }) {
  const [formData, setFormData] = useState({
    feedback_type: 'general',
    rating: 3,
    comment: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.comment.trim()) {
      alert('Please provide a comment');
      return;
    }
    
    if (formData.rating < 1 || formData.rating > 5) {
      alert('Please provide a valid rating between 1 and 5');
      return;
    }
    
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <VStack spacing={4}>
        <FormControl isRequired>
          <FormLabel>Feedback Type</FormLabel>
          <Select
            value={formData.feedback_type}
            onChange={(e) => setFormData({...formData, feedback_type: e.target.value})}
          >
            {FEEDBACK_TYPES.map(type => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </Select>
        </FormControl>

        <FormControl isRequired>
          <FormLabel>Rating (1-5)</FormLabel>
          <NumberInput
            min={1}
            max={5}
            value={formData.rating}
            onChange={(value) => setFormData({...formData, rating: parseInt(value)})}
          >
            <NumberInputField />
            <NumberInputStepper>
              <NumberIncrementStepper />
              <NumberDecrementStepper />
            </NumberInputStepper>
          </NumberInput>
        </FormControl>

        <FormControl isRequired>
          <FormLabel>Comment</FormLabel>
          <Textarea
            value={formData.comment}
            onChange={(e) => setFormData({...formData, comment: e.target.value})}
            placeholder="Share your feedback..."
            rows={4}
          />
        </FormControl>

        <Button type="submit" colorScheme="pueblo" w="full">
          Submit Feedback
        </Button>
      </VStack>
    </form>
  );
}
